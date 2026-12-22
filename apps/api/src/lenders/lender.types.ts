export type ApplicantType = 'single' | 'couple';

export type LenderRules = {
  id: string;
  name: string;
  interestRatePercent: number;
  assessmentBufferPercent: number;
  rentalIncomeShare: number;
  creditCardCommitmentRate: number;
  minLivingExpensesSingle: number;
  minLivingExpensesCouple: number;
  extraMinPerDependant: number;
  maxDebtToIncome: number;
};
