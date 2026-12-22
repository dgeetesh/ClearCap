import { calculateBorrowingPower } from '../calculations/calculator.js';
import type { LenderRules } from '../lenders/lender.types.js';
import { buildChatAnswer } from './build-chat-answer.js';

const lenders: LenderRules[] = [
  {
    id: 'lender-a',
    name: 'Lender A',
    interestRatePercent: 6.09,
    assessmentBufferPercent: 3.0,
    rentalIncomeShare: 0.8,
    creditCardCommitmentRate: 0.03,
    minLivingExpensesSingle: 2500,
    minLivingExpensesCouple: 3700,
    extraMinPerDependant: 900,
    maxDebtToIncome: 6,
  },
  {
    id: 'lender-b',
    name: 'Lender B',
    interestRatePercent: 5.89,
    assessmentBufferPercent: 3.0,
    rentalIncomeShare: 0.75,
    creditCardCommitmentRate: 0.038,
    minLivingExpensesSingle: 2700,
    minLivingExpensesCouple: 4000,
    extraMinPerDependant: 1000,
    maxDebtToIncome: 7,
  },
  {
    id: 'lender-c',
    name: 'Lender C',
    interestRatePercent: 6.29,
    assessmentBufferPercent: 2.5,
    rentalIncomeShare: 0.85,
    creditCardCommitmentRate: 0.03,
    minLivingExpensesSingle: 2400,
    minLivingExpensesCouple: 3500,
    extraMinPerDependant: 800,
    maxDebtToIncome: 6,
  },
];

const case1 = {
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

describe('buildChatAnswer', () => {
  it('adds a comparison table and why the lenders differ', () => {
    const baseline = calculateBorrowingPower(case1, lenders);
    const answer = buildChatAnswer({
      question: 'Why can this client borrow more from Lender C?',
      modelText: [
        'Lender C can lend more because it uses a lower expense floor.',
        '- **Lender A:** $579,000 (Servicing limit)',
        '- **Lender B:** $554,000 (Servicing limit)',
        '- **Lender C:** $607,000 (Servicing limit)',
      ].join('\n'),
      baseline,
      result: baseline,
      nextInputs: case1,
    });

    expect(answer).toContain(
      'Lender C can lend more because it uses a lower expense floor.',
    );
    expect(answer).toContain('| Lender | Maximum | Limit applied |');
    expect(answer).toContain('| Lender C | $607,000 | Servicing | $2,400 |');
    expect(answer).toContain('### Why the lenders differ');
    expect(answer).toContain('Lender C uses $2,400 living expenses');
    expect(answer).not.toContain('- **Lender A:** $579,000');
  });

  it('adds current, new, and change columns for a what-if', () => {
    const baseline = calculateBorrowingPower(case1, lenders);
    const nextInputs = { ...case1, creditCardLimits: 5000 };
    const result = calculateBorrowingPower(nextInputs, lenders);
    const answer = buildChatAnswer({
      question:
        'How much would the limit change if the credit card limit dropped to $5,000?',
      modelText:
        'Dropping the credit card limit to $5,000 increases each lender limit.',
      baseline,
      result,
      nextInputs,
    });

    expect(answer).toContain(
      '| Lender | Current limit | New limit | Change | Limit applied |',
    );
    expect(answer).toContain('| Lender A | $579,000 | $597,000 | +$18,000 | Servicing |');
    expect(answer).toContain('| Lender B | $554,000 | $578,000 | +$24,000 | Servicing |');
    expect(answer).toContain('| Lender C | $607,000 | $626,000 | +$19,000 | Servicing |');
    expect(answer).toContain('Credit card limit: $10,000 → $5,000');
    expect(answer).toContain('Lender A: $300 → $150');
    expect(answer).toContain('Lender B: $380 → $190');
    expect(answer).toContain('### What changed');
    expect(answer).not.toContain('### Why the lenders still differ');
  });

  it('does not add why the lenders differ when there is no car loan', () => {
    const baseline = calculateBorrowingPower(case1, lenders);
    const answer = buildChatAnswer({
      question: 'What if they paid off the car loan?',
      modelText:
        'This scenario already has $0 existing loan repayments, so paying off a car loan does not change the limits.',
      baseline,
      result: baseline,
      nextInputs: case1,
    });

    expect(answer).toContain(
      'This scenario already has $0 existing loan repayments',
    );
    expect(answer).toContain('| Lender | Maximum | Limit applied |');
    expect(answer).not.toContain('### Why the lenders differ');
  });

  it('does not claim the figures stayed the same when a $1 card change leaves limits unchanged', () => {
    const baseline = calculateBorrowingPower(case1, lenders);
    const nextInputs = { ...case1, creditCardLimits: 9999 };
    const result = calculateBorrowingPower(nextInputs, lenders);
    const answer = buildChatAnswer({
      question:
        'How much would the limit change if the credit card limit dropped by $1?',
      modelText: 'The rounded borrowing limits stayed the same.',
      baseline,
      result,
      nextInputs,
    });

    expect(result.lenders[0]?.maximumBorrowing).toBe(579000);
    expect(answer).toContain('Credit card limit: $10,000 → $9,999');
    expect(answer).toContain(
      'the updated figures still round down to the same $1,000 maximum',
    );
    expect(answer).not.toContain(
      'the updated inputs did not change the figures each lender uses',
    );
  });

  it('drops model prose that quotes an amount the calculator did not return', () => {
    const baseline = calculateBorrowingPower(case1, lenders);
    const answer = buildChatAnswer({
      question: 'Why can this client borrow more from Lender C?',
      modelText: 'Lender C can lend $999,999.',
      baseline,
      result: baseline,
      nextInputs: case1,
    });

    expect(answer).not.toContain('$999,999');
    expect(answer).toContain('| Lender C | $607,000 |');
  });
});
