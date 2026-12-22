import type { CalculationInput } from '../calculations/calculations.schema.js';
import type {
  CalculationResult,
  LenderCalculation,
} from '../calculations/calculator.js';

const MONEY_FIELDS = new Set([
  'netMonthlyIncome',
  'grossAnnualIncome',
  'rentalIncomeMonthly',
  'declaredLivingExpenses',
  'existingLoanRepayments',
  'existingLoanBalances',
  'creditCardLimits',
]);

const FIELD_LABELS: Record<keyof CalculationInput, string> = {
  applicantType: 'Applicant type',
  dependants: 'Dependants',
  netMonthlyIncome: 'Net monthly income',
  grossAnnualIncome: 'Gross annual income',
  rentalIncomeMonthly: 'Rental income',
  declaredLivingExpenses: 'Declared living expenses',
  existingLoanRepayments: 'Existing loan repayments',
  existingLoanBalances: 'Existing loan balances',
  creditCardLimits: 'Credit card limit',
  loanTermYears: 'Loan term',
};

export function buildChatAnswer(input: {
  question: string;
  modelText: string;
  baseline: CalculationResult;
  result: CalculationResult;
  nextInputs: CalculationInput;
}): string {
  const whatIf = inputsChanged(input.baseline.inputs, input.nextInputs);
  const prose = verifiedProse(
    keepProse(input.modelText),
    input.baseline,
    input.result,
  );
  const intro =
    prose ||
    (whatIf
      ? 'Here is how the borrowing limits change.'
      : 'Here is how the three lenders compare.');
  const explainDifference = shouldExplainLenderDifference(input.question);

  return [
    intro,
    whatIf
      ? whatIfTable(input.baseline, input.result)
      : comparisonTable(input.result),
    whatIf
      ? whatChangedSection(input.baseline, input.result, input.nextInputs)
      : '',
    explainDifference ? whyDifferSection(input.result, whatIf) : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

function shouldExplainLenderDifference(question: string): boolean {
  return /why|differ|difference|borrow more|holding|compare|which lender|highest/i.test(
    question,
  );
}

function verifiedProse(
  text: string,
  baseline: CalculationResult,
  result: CalculationResult,
): string {
  if (!text) {
    return text;
  }

  const allowed = allowedAmounts(baseline, result);
  const quoted = [...text.matchAll(/\$\s*([\d,]+(?:\.\d+)?)/g)].map((match) =>
    normalizeAmount(match[1] ?? ''),
  );

  return quoted.every((amount) => allowed.has(amount)) ? text : '';
}

function allowedAmounts(
  baseline: CalculationResult,
  result: CalculationResult,
): Set<string> {
  const amounts = new Set<string>();
  const add = (value: number) => {
    amounts.add(normalizeAmount(String(Math.round(value))));
    amounts.add(normalizeAmount(value.toFixed(2)));
    amounts.add(normalizeAmount(String(value)));
  };

  for (const input of [baseline.inputs, result.inputs]) {
    add(input.netMonthlyIncome);
    add(input.grossAnnualIncome);
    add(input.rentalIncomeMonthly);
    add(input.declaredLivingExpenses);
    add(input.existingLoanRepayments);
    add(input.existingLoanBalances);
    add(input.creditCardLimits);
    add(input.loanTermYears);
    add(input.dependants);
  }

  for (const lender of [...baseline.lenders, ...result.lenders]) {
    add(lender.maximumBorrowing);
    add(lender.monthlyRepayment);
    add(lender.livingExpensesUsed);
    add(lender.minimumLivingExpenses);
    add(lender.countedRentalIncome);
    add(lender.creditCardCommitment);
    add(lender.monthlySurplus);
    add(Math.floor(lender.servicingLimit));
    add(lender.servicingLimit);
    add(lender.dtiLimit);
    add(lender.interestRatePercent);
    add(lender.assessmentRatePercent);
  }

  for (const lender of result.lenders) {
    const previous = findLender(baseline, lender.lenderId);
    if (previous) {
      add(lender.maximumBorrowing - previous.maximumBorrowing);
      add(Math.abs(lender.maximumBorrowing - previous.maximumBorrowing));
    }
  }

  return amounts;
}

function normalizeAmount(value: string): string {
  return value.replace(/,/g, '').replace(/\.0+$/, '');
}

function keepProse(text: string): string {
  return text
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return true;
      }
      if (trimmed.startsWith('|') || /^\|?\s*-{3,}/.test(trimmed)) {
        return false;
      }
      if (/^#{1,4}\s+(what changed|why the lenders)/i.test(trimmed)) {
        return false;
      }
      return !/^[-*]\s+\*?\*?Lender\s+[ABC]/i.test(trimmed);
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function inputsChanged(
  current: CalculationInput,
  next: CalculationInput,
): boolean {
  return (Object.keys(FIELD_LABELS) as (keyof CalculationInput)[]).some(
    (key) => current[key] !== next[key],
  );
}

function comparisonTable(result: CalculationResult): string {
  const rows = result.lenders.map(
    (lender) =>
      `| ${lender.lenderName} | ${money(lender.maximumBorrowing)} | ${limitLabel(lender)} | ${money(lender.livingExpensesUsed)} | ${moneyExact(lender.monthlySurplus)} | ${money(lender.creditCardCommitment)} | ${money(Math.floor(lender.servicingLimit))} | ${money(lender.dtiLimit)} |`,
  );

  return [
    '### Figures from the calculator',
    '',
    '| Lender | Maximum | Limit applied | Living expenses used | Monthly surplus | Card commitment | Servicing limit | DTI limit |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

function whatIfTable(
  baseline: CalculationResult,
  result: CalculationResult,
): string {
  const rows = result.lenders.map((lender) => {
    const previous = findLender(baseline, lender.lenderId);
    const change = lender.maximumBorrowing - (previous?.maximumBorrowing ?? 0);
    return `| ${lender.lenderName} | ${money(previous?.maximumBorrowing ?? 0)} | ${money(lender.maximumBorrowing)} | ${signedMoney(change)} | ${limitLabel(lender)} |`;
  });

  return [
    '### Figures from the calculator',
    '',
    '| Lender | Current limit | New limit | Change | Limit applied |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

function whatChangedSection(
  baseline: CalculationResult,
  result: CalculationResult,
  nextInputs: CalculationInput,
): string {
  const changed = (
    Object.keys(FIELD_LABELS) as (keyof CalculationInput)[]
  ).filter((key) => baseline.inputs[key] !== nextInputs[key]);

  const lines = ['### What changed'];

  if (changed.length === 0) {
    lines.push(
      '- No client input changed, so the calculator returned the same limits.',
    );
  } else {
    for (const key of changed) {
      lines.push(
        `- ${FIELD_LABELS[key]}: ${formatInput(key, baseline.inputs[key])} → ${formatInput(key, nextInputs[key])}`,
      );
    }
  }

  if (
    baseline.inputs.creditCardLimits !== nextInputs.creditCardLimits ||
    result.lenders.some((lender) => {
      const previous = findLender(baseline, lender.lenderId);
      return previous?.creditCardCommitment !== lender.creditCardCommitment;
    })
  ) {
    lines.push(
      '- Credit card commitment = credit card limit × the lender rate. A lower commitment leaves more monthly surplus for servicing.',
    );
    for (const lender of result.lenders) {
      const previous = findLender(baseline, lender.lenderId);
      lines.push(
        `  - ${lender.lenderName}: ${moneyExact(previous?.creditCardCommitment ?? 0)} → ${moneyExact(lender.creditCardCommitment)}`,
      );
    }
  }

  lines.push('- Monthly surplus after the change:');
  for (const lender of result.lenders) {
    const previous = findLender(baseline, lender.lenderId);
    const change = lender.maximumBorrowing - (previous?.maximumBorrowing ?? 0);
    lines.push(
      `  - ${lender.lenderName}: ${moneyExact(previous?.monthlySurplus ?? 0)} → ${moneyExact(lender.monthlySurplus)}. Maximum ${change === 0 ? 'stayed the same' : `changed by ${signedMoney(change)}`}.`,
    );
  }

  if (
    result.lenders.every((lender) => {
      const previous = findLender(baseline, lender.lenderId);
      return previous?.maximumBorrowing === lender.maximumBorrowing;
    })
  ) {
    const figuresChanged = result.lenders.some((lender) => {
      const previous = findLender(baseline, lender.lenderId);
      return (
        previous?.monthlySurplus !== lender.monthlySurplus ||
        previous?.creditCardCommitment !== lender.creditCardCommitment ||
        previous?.livingExpensesUsed !== lender.livingExpensesUsed ||
        Math.floor(previous?.servicingLimit ?? 0) !==
          Math.floor(lender.servicingLimit)
      );
    });
    lines.push(
      figuresChanged
        ? '- The borrowing limits did not change, because the updated figures still round down to the same $1,000 maximum.'
        : '- The borrowing limits did not change.',
    );
  }

  return lines.join('\n');
}

function whyDifferSection(
  result: CalculationResult,
  afterWhatIf = false,
): string {
  const declared = result.inputs.declaredLivingExpenses;
  const lines = [
    afterWhatIf ? '### Why the lenders still differ' : '### Why the lenders differ',
    `- Each lender uses the higher of declared living expenses and its own minimum. This client declared ${money(declared)}.`,
  ];

  for (const lender of result.lenders) {
    lines.push(
      `- ${lender.lenderName} uses ${money(lender.livingExpensesUsed)} living expenses and a ${money(lender.creditCardCommitment)} card commitment, so monthly surplus is ${moneyExact(lender.monthlySurplus)}. Servicing limit ${money(Math.floor(lender.servicingLimit))}, DTI limit ${money(lender.dtiLimit)}, maximum ${money(lender.maximumBorrowing)} (${limitLabel(lender)}).`,
    );
  }

  const best = result.lenders.filter((lender) =>
    result.bestLenderIds.includes(lender.lenderId),
  );
  if (best.length > 0) {
    lines.push(
      `- Highest borrowing power: ${best.map((lender) => lender.lenderName).join(' and ')}.`,
    );
  } else {
    lines.push('- No lender can offer a loan on this scenario.');
  }

  return lines.join('\n');
}

function findLender(
  result: CalculationResult,
  lenderId: string,
): LenderCalculation | undefined {
  return result.lenders.find((lender) => lender.lenderId === lenderId);
}

function limitLabel(lender: LenderCalculation): string {
  return lender.limitApplied === 'dti' ? 'DTI' : 'Servicing';
}

function formatInput(
  key: keyof CalculationInput,
  value: CalculationInput[keyof CalculationInput],
): string {
  if (key === 'loanTermYears') {
    return `${value} years`;
  }
  if (MONEY_FIELDS.has(key) && typeof value === 'number') {
    return money(value);
  }
  return String(value);
}

function money(value: number): string {
  return `$${Math.round(value).toLocaleString('en-AU')}`;
}

function moneyExact(value: number): string {
  return `$${value.toLocaleString('en-AU', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function signedMoney(value: number): string {
  if (value === 0) {
    return '$0';
  }

  return `${value > 0 ? '+' : '-'}${money(Math.abs(value))}`;
}
