import { parseFormNumber } from "./format";
import type { CalculationInput, FormState } from "./types";

export const MAX_MONEY_AMOUNT = 50_000_000;
export const MAX_DEPENDANTS = 20;

const MONEY_FIELDS: { key: keyof FormState; label: string }[] = [
  { key: "netMonthlyIncome", label: "Net monthly income" },
  { key: "grossAnnualIncome", label: "Gross annual income" },
  { key: "rentalIncomeMonthly", label: "Rental income" },
  { key: "declaredLivingExpenses", label: "Declared living expenses" },
  { key: "existingLoanRepayments", label: "Existing loan repayments" },
  { key: "existingLoanBalances", label: "Existing loan balances" },
  { key: "creditCardLimits", label: "Total credit card limits" },
];

export function formFromInputs(inputs: CalculationInput): FormState {
  return {
    applicantType: inputs.applicantType,
    dependants: String(inputs.dependants),
    netMonthlyIncome: String(inputs.netMonthlyIncome),
    grossAnnualIncome: String(inputs.grossAnnualIncome),
    rentalIncomeMonthly: String(inputs.rentalIncomeMonthly),
    declaredLivingExpenses: String(inputs.declaredLivingExpenses),
    existingLoanRepayments: String(inputs.existingLoanRepayments),
    existingLoanBalances: String(inputs.existingLoanBalances),
    creditCardLimits: String(inputs.creditCardLimits),
    loanTermYears: String(inputs.loanTermYears),
  };
}

export function validateForm(values: FormState): {
  errors: Partial<Record<keyof FormState, string>>;
  input?: CalculationInput;
} {
  const errors: Partial<Record<keyof FormState, string>> = {};

  const dependants = parseFormNumber(values.dependants);
  if (values.dependants.trim() === "") {
    errors.dependants = "Number of dependants is required.";
  } else if (dependants === null) {
    errors.dependants = "Number of dependants must be a number.";
  } else if (!Number.isInteger(dependants)) {
    errors.dependants = "Number of dependants must be a whole number.";
  } else if (dependants < 0) {
    errors.dependants = "Number of dependants cannot be negative.";
  } else if (dependants > MAX_DEPENDANTS) {
    errors.dependants = `Number of dependants cannot exceed ${MAX_DEPENDANTS}.`;
  }

  const loanTermYears = parseFormNumber(values.loanTermYears);
  if (values.loanTermYears.trim() === "") {
    errors.loanTermYears = "Loan term is required.";
  } else if (loanTermYears === null) {
    errors.loanTermYears = "Loan term must be a number.";
  } else if (!Number.isInteger(loanTermYears)) {
    errors.loanTermYears = "Loan term must be a whole number of years.";
  } else if (loanTermYears < 1 || loanTermYears > 40) {
    errors.loanTermYears = "Loan term must be between 1 and 40 years.";
  }

  const money: Partial<CalculationInput> = {};
  for (const field of MONEY_FIELDS) {
    const raw = values[field.key];
    const parsed = parseFormNumber(raw);
    if (raw.trim() === "") {
      errors[field.key] = `${field.label} is required.`;
    } else if (parsed === null) {
      errors[field.key] = `${field.label} must be a number.`;
    } else if (parsed < 0) {
      errors[field.key] = `${field.label} cannot be negative.`;
    } else if (parsed > MAX_MONEY_AMOUNT) {
      errors[field.key] =
        `${field.label} cannot exceed $${MAX_MONEY_AMOUNT.toLocaleString("en-AU")}.`;
    } else {
      money[field.key as keyof CalculationInput] = parsed as never;
    }
  }

  if (
    money.netMonthlyIncome !== undefined &&
    money.grossAnnualIncome !== undefined &&
    money.netMonthlyIncome * 12 > money.grossAnnualIncome
  ) {
    errors.netMonthlyIncome =
      "Net monthly income cannot be higher than gross annual income.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    errors,
    input: {
      applicantType: values.applicantType,
      dependants: dependants as number,
      netMonthlyIncome: money.netMonthlyIncome as number,
      grossAnnualIncome: money.grossAnnualIncome as number,
      rentalIncomeMonthly: money.rentalIncomeMonthly as number,
      declaredLivingExpenses: money.declaredLivingExpenses as number,
      existingLoanRepayments: money.existingLoanRepayments as number,
      existingLoanBalances: money.existingLoanBalances as number,
      creditCardLimits: money.creditCardLimits as number,
      loanTermYears: loanTermYears as number,
    },
  };
}
