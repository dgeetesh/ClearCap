import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { CalculationResult } from '../calculations/calculator.js';
import { CalculationsService } from '../calculations/calculations.service.js';
import { calculationInputSchema } from '../calculations/calculations.schema.js';
import { buildAiCallLog } from './ai-call-log.js';
import { AiProviderFactory } from './ai.provider.factory.js';
import type { ChatRequest } from './chat.schema.js';
import type { AiProvider, ModelTurn, ToolDefinition } from './ai.types.js';
import { buildChatAnswer } from './build-chat-answer.js';
import { formatChatAnswer } from './format-chat-answer.js';

export const SYSTEM_PROMPT = `You are ClearCap's broker assistant.
Answer only questions about the current borrowing-power scenario.
You must not do arithmetic yourself. Every number in your answer must come from the calculate_borrowing_power tool.
If the user asks for personal financial advice, such as whether a client should buy a property, politely decline and explain that you can only compare lender results and run what-if calculations.
If the question is unrelated to this scenario, politely decline and explain what you can help with.
Write two to four sentences that answer the question in plain language a broker can follow.
Explain why the lenders differ, using living expenses used, monthly surplus, credit card commitment, and whether servicing or DTI applied.
For a what-if, say what input changed and how each maximum moved, using previousMaximumBorrowing and changeFromCurrent.
If changeFromCurrent is 0, say the limit did not change and why.
The server will add the comparison table from the calculator. Do not build a table or a lender amount list.
Use the current scenario limits when you describe a lender. Do not say a lender switches to servicing or DTI unless the tool result shows a different limitApplied from the current scenario.
Call the expense figure living expenses used. Do not call a lender minimum "declared living expenses".
The current scenario already includes existing loan repayments and balances. If those amounts are 0, say there is no car loan to pay off. Do not ask the broker to re-enter figures that are already in the scenario.
Write naturally. Say "Lender C uses $2,400 of living expenses". Refer to the applicant as the client.
Keep the explanation practical. Do not invent figures.`;

const CALCULATE_TOOL: ToolDefinition = {
  name: 'calculate_borrowing_power',
  description:
    'Calculate borrowing power for the current scenario. Pass only the inputs that change. Omit unchanged fields.',
  parameters: {
    type: 'object',
    additionalProperties: false,
    properties: {
      applicantType: { type: 'string', enum: ['single', 'couple'] },
      dependants: { type: 'integer', minimum: 0, maximum: 20 },
      netMonthlyIncome: { type: 'number', minimum: 0, maximum: 50000000 },
      grossAnnualIncome: { type: 'number', minimum: 0, maximum: 50000000 },
      rentalIncomeMonthly: { type: 'number', minimum: 0, maximum: 50000000 },
      declaredLivingExpenses: { type: 'number', minimum: 0, maximum: 50000000 },
      existingLoanRepayments: { type: 'number', minimum: 0, maximum: 50000000 },
      existingLoanBalances: { type: 'number', minimum: 0, maximum: 50000000 },
      creditCardLimits: { type: 'number', minimum: 0, maximum: 50000000 },
      loanTermYears: { type: 'integer', minimum: 1, maximum: 40 },
    },
  },
};

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly calculationsService: CalculationsService,
    private readonly providerFactory: AiProviderFactory,
  ) {}

  async ask(request: ChatRequest) {
    if (!this.providerFactory.isConfigured()) {
      throw new ServiceUnavailableException(
        'The AI assistant is not configured. The calculator still works.',
      );
    }

    const baseline = await this.calculationsService.calculate(request.scenario);
    const provider = this.providerFactory.getProvider();
    const messages = [
      ...request.history,
      {
        role: 'user' as const,
        content: `Current scenario: ${JSON.stringify(request.scenario)}\nCurrent results:\n${formatBaseline(baseline)}\nCall calculate_borrowing_power before quoting any amount. Use previousMaximumBorrowing and changeFromCurrent from the tool result when you explain a what-if.\nQuestion: ${request.message}`,
      },
    ];

    try {
      let first = await this.completeAndLog(provider, {
        system: SYSTEM_PROMPT,
        messages,
        tools: [CALCULATE_TOOL],
      });

      if (first.toolCalls.length === 0 && !isSafeDecline(first.text)) {
        first = await this.completeAndLog(provider, {
          system: SYSTEM_PROMPT,
          messages: [
            ...messages,
            {
              role: 'user',
              content:
                'Call calculate_borrowing_power before quoting any amount. Do not invent figures.',
            },
          ],
          tools: [CALCULATE_TOOL],
        });
      }

      if (first.toolCalls.length === 0) {
        return {
          answer: quotesAmount(first.text)
            ? buildChatAnswer({
                question: request.message,
                modelText: '',
                baseline,
                result: baseline,
                nextInputs: request.scenario,
              })
            : formatChatAnswer(
                first.text ||
                  'I can compare lender results and run what-if calculations for this scenario.',
              ),
          toolCalls: [],
          baseline,
        };
      }

      const toolResults = [];
      for (const call of first.toolCalls) {
        if (call.name !== 'calculate_borrowing_power') {
          continue;
        }

        const parsed = calculationInputSchema.safeParse({
          ...request.scenario,
          ...call.arguments,
        });
        if (!parsed.success) {
          continue;
        }

        const result = await this.calculationsService.calculate(parsed.data);
        toolResults.push({
          id: call.id,
          name: call.name,
          arguments: call.arguments,
          result: summarise(result, baseline),
          calculation: result,
          inputs: parsed.data,
        });
      }

      const second = await this.completeAndLog(provider, {
        system: SYSTEM_PROMPT,
        messages,
        tools: [CALCULATE_TOOL],
        toolResults: toolResults.map((item) => ({
          id: item.id,
          name: item.name,
          arguments: item.arguments,
          result: item.result,
        })),
        continuation: first.continuation,
      });

      const latest = toolResults.at(-1);

      return {
        answer: latest
          ? buildChatAnswer({
              question: request.message,
              modelText: formatChatAnswer(second.text || ''),
              baseline,
              result: latest.calculation,
              nextInputs: latest.inputs,
            })
          : buildChatAnswer({
              question: request.message,
              modelText: '',
              baseline,
              result: baseline,
              nextInputs: request.scenario,
            }),
        toolCalls: toolResults.map((item) => ({
          name: item.name,
          result: item.result,
        })),
        baseline,
      };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      throw new ServiceUnavailableException(
        'The AI assistant is unavailable right now. The calculator still works.',
      );
    }
  }

  private async completeAndLog(
    provider: AiProvider,
    input: Parameters<AiProvider['complete']>[0],
  ): Promise<ModelTurn> {
    const started = Date.now();

    try {
      const turn = await withTimeout(provider.complete(input), 20000);
      this.writeAiCallLog({
        toolsCalled: turn.toolCalls.map((call) => call.name),
        responseTimeMs: Date.now() - started,
        usage: turn.usage,
        ok: true,
      });
      return turn;
    } catch (error) {
      this.writeAiCallLog({
        toolsCalled: [],
        responseTimeMs: Date.now() - started,
        ok: false,
      });
      throw error;
    }
  }

  private writeAiCallLog(input: {
    toolsCalled: string[];
    responseTimeMs: number;
    usage?: ModelTurn['usage'];
    ok: boolean;
  }) {
    this.logger.log(
      JSON.stringify(
        buildAiCallLog({
          provider: this.providerFactory.getProviderName(),
          model: this.providerFactory.getModelName(),
          toolsCalled: input.toolsCalled,
          responseTimeMs: input.responseTimeMs,
          usage: input.usage,
          ok: input.ok,
        }),
      ),
    );
  }
}

function summarise(
  result: CalculationResult,
  baseline: CalculationResult,
) {
  return {
    lenders: result.lenders.map((lender) => {
      const previous = baseline.lenders.find(
        (item) => item.lenderId === lender.lenderId,
      );
      const previousMaximumBorrowing = previous?.maximumBorrowing ?? 0;

      return {
        lender: lender.lenderName,
        maximumBorrowing: lender.maximumBorrowing,
        previousMaximumBorrowing,
        changeFromCurrent: lender.maximumBorrowing - previousMaximumBorrowing,
        monthlyRepayment: lender.monthlyRepayment,
        limitApplied: lender.limitApplied,
        monthlySurplus: Number(lender.monthlySurplus.toFixed(2)),
        surplusIsZeroOrNegative: lender.surplusIsZeroOrNegative,
        livingExpensesUsed: lender.livingExpensesUsed,
        creditCardCommitment: lender.creditCardCommitment,
        servicingLimit: Math.floor(lender.servicingLimit),
        dtiLimit: lender.dtiLimit,
      };
    }),
    bestLenderIds: result.bestLenderIds,
  };
}

function quotesAmount(text: string): boolean {
  return /\$\s*\d/.test(text);
}

function isSafeDecline(text: string): boolean {
  return (
    Boolean(text) &&
    !quotesAmount(text) &&
    /only compare|unrelated|financial advice|what I can help/i.test(text)
  );
}

function formatBaseline(baseline: CalculationResult) {
  return baseline.lenders
    .map(
      (lender) =>
        `- ${lender.lenderName}: maximum $${lender.maximumBorrowing.toLocaleString('en-AU')}, ${lender.limitApplied}, living expenses used $${lender.livingExpensesUsed.toLocaleString('en-AU')}, monthly surplus $${lender.monthlySurplus.toFixed(2)}, credit card commitment $${lender.creditCardCommitment.toLocaleString('en-AU')}, servicing limit $${Math.floor(lender.servicingLimit).toLocaleString('en-AU')}, DTI limit $${lender.dtiLimit.toLocaleString('en-AU')}`,
    )
    .join('\n');
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('AI request timed out')), ms);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}
