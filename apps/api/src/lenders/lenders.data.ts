import type { LenderRules } from './lender.types.js';

/**
 * Temporary in-memory lender rules so the calculator can run before Prisma is
 * added. The assignment requires these rules to live in PostgreSQL, so a new
 * lender can be added without a code change. The calculator already reads
 * rules through LendersService, so that swap does not change the maths.
 */
export const LENDER_RULES: LenderRules[] = [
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
