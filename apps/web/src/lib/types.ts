export type ApplicantType = "single" | "couple";

export type CalculationInput = {
  applicantType: ApplicantType;
  dependants: number;
  netMonthlyIncome: number;
  grossAnnualIncome: number;
  rentalIncomeMonthly: number;
  declaredLivingExpenses: number;
  existingLoanRepayments: number;
  existingLoanBalances: number;
  creditCardLimits: number;
  loanTermYears: number;
};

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
  limitApplied: "servicing" | "dti";
  surplusIsZeroOrNegative: boolean;
  monthlyRepayment: number;
};

export type CalculationResult = {
  inputs: CalculationInput;
  lenders: LenderCalculation[];
  bestLenderIds: string[];
};

export type FormState = {
  applicantType: ApplicantType;
  dependants: string;
  netMonthlyIncome: string;
  grossAnnualIncome: string;
  rentalIncomeMonthly: string;
  declaredLivingExpenses: string;
  existingLoanRepayments: string;
  existingLoanBalances: string;
  creditCardLimits: string;
  loanTermYears: string;
};

export type SavedScenario = {
  id: string;
  name: string;
  inputs: CalculationInput;
  results: CalculationResult;
  createdAt: string;
  updatedAt: string;
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

export type ChatResponse = {
  answer: string;
  toolCalls: { name: string; result: unknown }[];
};
