import type { FormState } from "./types";

export const EMPTY_FORM: FormState = {
  applicantType: "single",
  dependants: "0",
  netMonthlyIncome: "",
  grossAnnualIncome: "",
  rentalIncomeMonthly: "0",
  declaredLivingExpenses: "",
  existingLoanRepayments: "0",
  existingLoanBalances: "0",
  creditCardLimits: "0",
  loanTermYears: "30",
};

export const SAMPLE_CASES: { id: string; label: string; hint: string; values: FormState }[] = [
  {
    id: "case-1",
    label: "Case 1",
    hint: "Single, no dependants",
    values: {
      applicantType: "single",
      dependants: "0",
      netMonthlyIncome: "7500",
      grossAnnualIncome: "130000",
      rentalIncomeMonthly: "0",
      declaredLivingExpenses: "2200",
      existingLoanRepayments: "0",
      existingLoanBalances: "0",
      creditCardLimits: "10000",
      loanTermYears: "30",
    },
  },
  {
    id: "case-2",
    label: "Case 2",
    hint: "Couple, 2 dependants",
    values: {
      applicantType: "couple",
      dependants: "2",
      netMonthlyIncome: "12800",
      grossAnnualIncome: "160000",
      rentalIncomeMonthly: "2400",
      declaredLivingExpenses: "4500",
      existingLoanRepayments: "650",
      existingLoanBalances: "25000",
      creditCardLimits: "15000",
      loanTermYears: "30",
    },
  },
  {
    id: "case-3",
    label: "Case 3",
    hint: "Tight budget",
    values: {
      applicantType: "single",
      dependants: "1",
      netMonthlyIncome: "4000",
      grossAnnualIncome: "65000",
      rentalIncomeMonthly: "0",
      declaredLivingExpenses: "3000",
      existingLoanRepayments: "600",
      existingLoanBalances: "20000",
      creditCardLimits: "5000",
      loanTermYears: "30",
    },
  },
];
