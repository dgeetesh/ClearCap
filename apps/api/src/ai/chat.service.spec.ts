import { Logger } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import type { AiProviderFactory } from './ai.provider.factory.js';
import type { CalculationsService } from '../calculations/calculations.service.js';
import type { CalculationResult } from '../calculations/calculator.js';

const scenario = {
  applicantType: 'single' as const,
  dependants: 0,
  netMonthlyIncome: 7500,
  grossAnnualIncome: 130000,
  rentalIncomeMonthly: 0,
  declaredLivingExpenses: 2200,
  existingLoanRepayments: 0,
  existingLoanBalances: 0,
  creditCardLimits: 10000,
  loanTermYears: 30,
};

const baseline: CalculationResult = {
  inputs: scenario,
  lenders: [
    {
      lenderId: 'lender-c',
      lenderName: 'Lender C',
      interestRatePercent: 6.29,
      assessmentRatePercent: 8.79,
      minimumLivingExpenses: 2400,
      livingExpensesUsed: 2400,
      countedRentalIncome: 0,
      creditCardCommitment: 300,
      monthlySurplus: 4800,
      servicingLimit: 607934,
      dtiLimit: 780000,
      maximumBorrowing: 607000,
      limitApplied: 'servicing',
      surplusIsZeroOrNegative: false,
      monthlyRepayment: 3753.21,
    },
  ],
  bestLenderIds: ['lender-c'],
};

describe('ChatService AI logging', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs prompt version, tools, response time, and token cost without the API key', async () => {
    process.env.OPENAI_API_KEY = 'secret-openai-key';
    const logs: string[] = [];
    vi.spyOn(Logger.prototype, 'log').mockImplementation((message) => {
      logs.push(String(message));
    });

    const calculations = {
      calculate: async () => baseline,
    } as unknown as CalculationsService;

    const complete = vi
      .fn()
      .mockResolvedValueOnce({
        text: '',
        toolCalls: [
          {
            id: 'call-1',
            name: 'calculate_borrowing_power',
            arguments: {},
          },
        ],
        usage: { inputTokens: 1000, outputTokens: 200, totalTokens: 1200 },
      })
      .mockResolvedValueOnce({
        text: 'Lender C: $607,000 (Servicing limit)',
        toolCalls: [],
        usage: { inputTokens: 1400, outputTokens: 80, totalTokens: 1480 },
      });

    const factory = {
      isConfigured: () => true,
      getProvider: () => ({ complete }),
      getProviderName: () => 'openai',
      getModelName: () => 'gpt-4o-mini',
    } as unknown as AiProviderFactory;

    const service = new ChatService(calculations, factory);
    await service.ask({
      message: 'Why can this client borrow more from Lender C?',
      scenario,
      history: [],
    });

    expect(logs).toHaveLength(2);
    const first = JSON.parse(logs[0] ?? '{}') as {
      promptVersion: string;
      toolsCalled: string[];
      responseTimeMs: number;
      tokenCostUsd: number;
    };
    expect(first.promptVersion).toBe('clearcap-broker-v5');
    expect(first.toolsCalled).toEqual(['calculate_borrowing_power']);
    expect(first.responseTimeMs).toBeGreaterThanOrEqual(0);
    expect(first.tokenCostUsd).toBe(0.00027);
    expect(logs.join('\n')).not.toContain('secret-openai-key');
  });

  it('does not return an invented amount when the model skips the tool', async () => {
    const calculations = {
      calculate: async () => baseline,
    } as unknown as CalculationsService;

    const complete = vi
      .fn()
      .mockResolvedValueOnce({
        text: 'Lender C can lend $999,999.',
        toolCalls: [],
      })
      .mockResolvedValueOnce({
        text: 'Lender C can lend $999,999.',
        toolCalls: [],
      });

    const factory = {
      isConfigured: () => true,
      getProvider: () => ({ complete }),
      getProviderName: () => 'openai',
      getModelName: () => 'gpt-4o-mini',
    } as unknown as AiProviderFactory;

    const service = new ChatService(calculations, factory);
    const response = await service.ask({
      message: 'Why can this client borrow more from Lender C?',
      scenario,
      history: [],
    });

    expect(complete).toHaveBeenCalledTimes(2);
    expect(response.answer).not.toContain('$999,999');
    expect(response.answer).toContain('$607,000');
    expect(response.toolCalls).toEqual([]);
  });
});
