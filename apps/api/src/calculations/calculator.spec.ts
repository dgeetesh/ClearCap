import {
  calculateBorrowingPower,
  roundDownToThousand,
  roundToCent,
} from './calculator.js';
import type { CalculationInput } from './calculations.schema.js';
import type { LenderRules } from '../lenders/lender.types.js';

const LENDER_RULES: LenderRules[] = [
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

const case1: CalculationInput = {
  applicantType: 'single',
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

const case2: CalculationInput = {
  applicantType: 'couple',
  dependants: 2,
  netMonthlyIncome: 12800,
  grossAnnualIncome: 160000,
  rentalIncomeMonthly: 2400,
  declaredLivingExpenses: 4500,
  existingLoanRepayments: 650,
  existingLoanBalances: 25000,
  creditCardLimits: 15000,
  loanTermYears: 30,
};

const case3: CalculationInput = {
  applicantType: 'single',
  dependants: 1,
  netMonthlyIncome: 4000,
  grossAnnualIncome: 65000,
  rentalIncomeMonthly: 0,
  declaredLivingExpenses: 3000,
  existingLoanRepayments: 600,
  existingLoanBalances: 20000,
  creditCardLimits: 5000,
  loanTermYears: 30,
};

const expected = [
  { input: case1, lenderId: 'lender-a', maximumBorrowing: 579000, limitApplied: 'servicing', monthlyRepayment: 3504.97 },
  { input: case1, lenderId: 'lender-b', maximumBorrowing: 554000, limitApplied: 'servicing', monthlyRepayment: 3282.43 },
  { input: case1, lenderId: 'lender-c', maximumBorrowing: 607000, limitApplied: 'servicing', monthlyRepayment: 3753.21 },
  { input: case2, lenderId: 'lender-a', maximumBorrowing: 935000, limitApplied: 'dti', monthlyRepayment: 5660.01 },
  { input: case2, lenderId: 'lender-b', maximumBorrowing: 926000, limitApplied: 'servicing', monthlyRepayment: 5486.52 },
  { input: case2, lenderId: 'lender-c', maximumBorrowing: 935000, limitApplied: 'dti', monthlyRepayment: 5781.3 },
  { input: case3, lenderId: 'lender-a', maximumBorrowing: 0, limitApplied: 'servicing', monthlyRepayment: 0 },
  { input: case3, lenderId: 'lender-b', maximumBorrowing: 0, limitApplied: 'servicing', monthlyRepayment: 0 },
  { input: case3, lenderId: 'lender-c', maximumBorrowing: 6000, limitApplied: 'servicing', monthlyRepayment: 37.1 },
] as const;

describe('calculateBorrowingPower', () => {
  it.each(expected)(
    'matches the reference result for $lenderId',
    ({ input, lenderId, maximumBorrowing, limitApplied, monthlyRepayment }) => {
      const result = calculateBorrowingPower(input, LENDER_RULES);
      const lender = result.lenders.find((item) => item.lenderId === lenderId);

      expect(lender).toBeDefined();
      expect(lender?.maximumBorrowing).toBe(maximumBorrowing);
      expect(lender?.limitApplied).toBe(limitApplied);
      expect(lender?.monthlyRepayment).toBe(monthlyRepayment);
    },
  );

  it('uses the lender minimum when declared expenses are lower', () => {
    const result = calculateBorrowingPower(case1, LENDER_RULES);
    const lenderA = result.lenders.find((item) => item.lenderId === 'lender-a');

    expect(lenderA?.livingExpensesUsed).toBe(2500);
    expect(lenderA?.monthlySurplus).toBe(4700);
  });

  it('marks a zero result when monthly surplus is negative', () => {
    const result = calculateBorrowingPower(case3, LENDER_RULES);
    const lenderA = result.lenders.find((item) => item.lenderId === 'lender-a');

    expect(lenderA?.surplusIsZeroOrNegative).toBe(true);
    expect(lenderA?.maximumBorrowing).toBe(0);
    expect(lenderA?.monthlyRepayment).toBe(0);
  });

  it('highlights every lender that offers the highest amount', () => {
    const result = calculateBorrowingPower(case2, LENDER_RULES);

    expect(result.bestLenderIds).toEqual(['lender-a', 'lender-c']);
  });
});

describe('calculator edge cases', () => {
  it('uses declared expenses when they are higher than the lender minimum', () => {
    const result = calculateBorrowingPower(
      { ...case1, declaredLivingExpenses: 4000 },
      LENDER_RULES,
    );
    const lenderA = result.lenders.find((item) => item.lenderId === 'lender-a');

    expect(lenderA?.livingExpensesUsed).toBe(4000);
    expect(lenderA?.monthlySurplus).toBe(3200);
    expect(lenderA?.maximumBorrowing).toBe(394000);
    expect(lenderA?.monthlyRepayment).toBe(2385.08);
  });

  it('returns zero when monthly surplus is exactly zero', () => {
    const result = calculateBorrowingPower(
      {
        ...case1,
        netMonthlyIncome: 2800,
        declaredLivingExpenses: 2500,
      },
      LENDER_RULES,
    );
    const lenderA = result.lenders.find((item) => item.lenderId === 'lender-a');

    expect(lenderA?.monthlySurplus).toBe(0);
    expect(lenderA?.maximumBorrowing).toBe(0);
    expect(lenderA?.limitApplied).toBe('servicing');
  });

  it('applies the DTI limit when income is high but gross income is modest', () => {
    const result = calculateBorrowingPower(
      {
        applicantType: 'couple',
        dependants: 0,
        netMonthlyIncome: 20000,
        grossAnnualIncome: 80000,
        rentalIncomeMonthly: 0,
        declaredLivingExpenses: 4000,
        existingLoanRepayments: 0,
        existingLoanBalances: 0,
        creditCardLimits: 0,
        loanTermYears: 30,
      },
      LENDER_RULES,
    );

    expect(result.lenders.map((lender) => lender.maximumBorrowing)).toEqual([
      480000, 560000, 480000,
    ]);
    expect(result.lenders.every((lender) => lender.limitApplied === 'dti')).toBe(
      true,
    );
    expect(result.bestLenderIds).toEqual(['lender-b']);
  });

  it('floors a negative DTI limit at zero', () => {
    const result = calculateBorrowingPower(
      {
        ...case1,
        netMonthlyIncome: 10000,
        grossAnnualIncome: 10000,
        declaredLivingExpenses: 2500,
        creditCardLimits: 0,
        existingLoanBalances: 80000,
      },
      LENDER_RULES,
    );

    expect(result.lenders.every((lender) => lender.dtiLimit === 0)).toBe(true);
    expect(result.lenders.every((lender) => lender.maximumBorrowing === 0)).toBe(
      true,
    );
    expect(result.bestLenderIds).toEqual([]);
  });

  it('reduces borrowing power on a shorter loan term', () => {
    const thirtyYear = calculateBorrowingPower(case1, LENDER_RULES);
    const fifteenYear = calculateBorrowingPower(
      { ...case1, loanTermYears: 15 },
      LENDER_RULES,
    );

    expect(fifteenYear.lenders[0].maximumBorrowing).toBe(460000);
    expect(fifteenYear.lenders[0].monthlyRepayment).toBe(3904.14);
    expect(fifteenYear.lenders[0].maximumBorrowing).toBeLessThan(
      thirtyYear.lenders[0].maximumBorrowing,
    );
  });

  it('counts a different share of rental income for each lender', () => {
    const result = calculateBorrowingPower(
      {
        applicantType: 'couple',
        dependants: 0,
        netMonthlyIncome: 8000,
        grossAnnualIncome: 140000,
        rentalIncomeMonthly: 3000,
        declaredLivingExpenses: 4000,
        existingLoanRepayments: 0,
        existingLoanBalances: 0,
        creditCardLimits: 0,
        loanTermYears: 30,
      },
      LENDER_RULES,
    );

    expect(result.lenders.map((lender) => lender.countedRentalIncome)).toEqual([
      2400, 2250, 2550,
    ]);
    expect(result.lenders.map((lender) => lender.maximumBorrowing)).toEqual([
      789000, 784000, 829000,
    ]);
  });

  it('reduces surplus when credit card limits are large', () => {
    const result = calculateBorrowingPower(
      { ...case1, creditCardLimits: 100000 },
      LENDER_RULES,
    );

    expect(result.lenders.map((lender) => lender.maximumBorrowing)).toEqual([
      246000, 125000, 265000,
    ]);
  });

  it('returns zero for an empty household with no income', () => {
    const result = calculateBorrowingPower(
      {
        applicantType: 'single',
        dependants: 0,
        netMonthlyIncome: 0,
        grossAnnualIncome: 0,
        rentalIncomeMonthly: 0,
        declaredLivingExpenses: 0,
        existingLoanRepayments: 0,
        existingLoanBalances: 0,
        creditCardLimits: 0,
        loanTermYears: 30,
      },
      LENDER_RULES,
    );

    expect(result.lenders.every((lender) => lender.maximumBorrowing === 0)).toBe(
      true,
    );
    expect(result.bestLenderIds).toEqual([]);
  });

  it('rounds loan amounts down to the nearest thousand and repayments to the cent', () => {
    expect(roundDownToThousand(579455.12)).toBe(579000);
    expect(roundDownToThousand(999.99)).toBe(0);
    expect(roundToCent(3504.974)).toBe(3504.97);
  });
});
