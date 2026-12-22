import type { ApplicantType, LenderRules } from '../lenders/lender.types.js';
import type { CalculationInput } from './calculations.schema.js';

export type LimitApplied = 'servicing' | 'dti';

export type LenderCalculation = {
  lenderId: string;
  lenderName: string;
  interestRatePercent: number;
  assessmentRatePercent: number;
  minimumLivingExpenses: number;
  livingExpensesUsed: number;
  countedRentalIncome: number;
  creditCardCommitment: number;
  monthlySurplus: number;
  servicingLimit: number;
  dtiLimit: number;
  maximumBorrowing: number;
  limitApplied: LimitApplied;
  surplusIsZeroOrNegative: boolean;
  monthlyRepayment: number;
};

export type CalculationResult = {
  inputs: CalculationInput;
  lenders: LenderCalculation[];
  bestLenderIds: string[];
};

export function monthlyRate(annualPercent: number): number {
  return annualPercent / 100 / 12;
}

export function roundToCent(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundDownToThousand(value: number): number {
  if (value <= 0) {
    return 0;
  }

  return Math.floor(value / 1000) * 1000;
}

export function minimumLivingExpenses(
  lender: LenderRules,
  applicantType: ApplicantType,
  dependants: number,
): number {
  const base =
    applicantType === 'couple'
      ? lender.minLivingExpensesCouple
      : lender.minLivingExpensesSingle;

  return base + lender.extraMinPerDependant * dependants;
}

/**
 * Loan principal whose monthly P&I repayment equals `surplus`
 * at the given annual rate over `termYears`.
 *
 * P_max = Surplus × (1 − (1 + r)^(−n)) / r
 */
export function maxPrincipalFromSurplus(
  surplus: number,
  annualRatePercent: number,
  termYears: number,
): number {
  if (surplus <= 0) {
    return 0;
  }

  const r = monthlyRate(annualRatePercent);
  const n = termYears * 12;

  if (r === 0) {
    return surplus * n;
  }

  return (surplus * (1 - (1 + r) ** -n)) / r;
}

/**
 * Monthly principal-and-interest repayment for a loan of `principal`.
 *
 * Repayment = P × r / (1 − (1 + r)^(−n))
 */
export function monthlyRepayment(
  principal: number,
  annualRatePercent: number,
  termYears: number,
): number {
  if (principal <= 0) {
    return 0;
  }

  const r = monthlyRate(annualRatePercent);
  const n = termYears * 12;

  if (r === 0) {
    return roundToCent(principal / n);
  }

  return roundToCent((principal * r) / (1 - (1 + r) ** -n));
}

export function calculateForLender(
  input: CalculationInput,
  lender: LenderRules,
): LenderCalculation {
  const minimumExpenses = minimumLivingExpenses(
    lender,
    input.applicantType,
    input.dependants,
  );
  const livingExpensesUsed = Math.max(
    input.declaredLivingExpenses,
    minimumExpenses,
  );
  const countedRentalIncome = input.rentalIncomeMonthly * lender.rentalIncomeShare;
  const creditCardCommitment =
    input.creditCardLimits * lender.creditCardCommitmentRate;
  const monthlySurplus =
    input.netMonthlyIncome +
    countedRentalIncome -
    livingExpensesUsed -
    input.existingLoanRepayments -
    creditCardCommitment;

  const assessmentRatePercent =
    lender.interestRatePercent + lender.assessmentBufferPercent;
  const servicingLimit = maxPrincipalFromSurplus(
    monthlySurplus,
    assessmentRatePercent,
    input.loanTermYears,
  );
  const dtiLimit = Math.max(
    0,
    input.grossAnnualIncome * lender.maxDebtToIncome - input.existingLoanBalances,
  );

  const unconstrainedMax = Math.min(servicingLimit, dtiLimit);
  const maximumBorrowing = roundDownToThousand(unconstrainedMax);
  const surplusIsZeroOrNegative = monthlySurplus <= 0;
  const limitApplied: LimitApplied =
    surplusIsZeroOrNegative || servicingLimit <= dtiLimit ? 'servicing' : 'dti';

  return {
    lenderId: lender.id,
    lenderName: lender.name,
    interestRatePercent: lender.interestRatePercent,
    assessmentRatePercent,
    minimumLivingExpenses: minimumExpenses,
    livingExpensesUsed,
    countedRentalIncome,
    creditCardCommitment,
    monthlySurplus,
    servicingLimit,
    dtiLimit,
    maximumBorrowing,
    limitApplied,
    surplusIsZeroOrNegative,
    monthlyRepayment: monthlyRepayment(
      maximumBorrowing,
      lender.interestRatePercent,
      input.loanTermYears,
    ),
  };
}

export function calculateBorrowingPower(
  input: CalculationInput,
  lenders: LenderRules[],
): CalculationResult {
  const results = lenders.map((lender) => calculateForLender(input, lender));
  const highest = Math.max(...results.map((result) => result.maximumBorrowing), 0);

  return {
    inputs: input,
    lenders: results,
    bestLenderIds: results
      .filter((result) => result.maximumBorrowing === highest && highest > 0)
      .map((result) => result.lenderId),
  };
}
