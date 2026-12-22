"use client";

import { useMemo, useState } from "react";
import { ClientForm } from "@/components/client-form";
import { ResultsPanel } from "@/components/results-panel";
import { ApiError, calculateBorrowingPower } from "@/lib/api";
import { parseFormNumber } from "@/lib/format";
import { EMPTY_FORM, SAMPLE_CASES } from "@/lib/sample-cases";
import type { CalculationInput, CalculationResult, FormState } from "@/lib/types";

const MONEY_FIELDS: { key: keyof FormState; label: string }[] = [
  { key: "netMonthlyIncome", label: "Net monthly income" },
  { key: "grossAnnualIncome", label: "Gross annual income" },
  { key: "rentalIncomeMonthly", label: "Rental income" },
  { key: "declaredLivingExpenses", label: "Declared living expenses" },
  { key: "existingLoanRepayments", label: "Existing loan repayments" },
  { key: "existingLoanBalances", label: "Existing loan balances" },
  { key: "creditCardLimits", label: "Total credit card limits" },
];

function validateForm(values: FormState): {
  errors: Partial<Record<keyof FormState, string>>;
  input?: CalculationInput;
} {
  const errors: Partial<Record<keyof FormState, string>> = {};

  const dependants = parseFormNumber(values.dependants);
  if (dependants === null) {
    errors.dependants = "Number of dependants is required.";
  } else if (!Number.isInteger(dependants)) {
    errors.dependants = "Number of dependants must be a whole number.";
  } else if (dependants < 0) {
    errors.dependants = "Number of dependants cannot be negative.";
  }

  const loanTermYears = parseFormNumber(values.loanTermYears);
  if (loanTermYears === null) {
    errors.loanTermYears = "Loan term is required.";
  } else if (!Number.isInteger(loanTermYears)) {
    errors.loanTermYears = "Loan term must be a whole number of years.";
  } else if (loanTermYears < 1 || loanTermYears > 40) {
    errors.loanTermYears = "Loan term must be between 1 and 40 years.";
  }

  const money: Partial<CalculationInput> = {};
  for (const field of MONEY_FIELDS) {
    const parsed = parseFormNumber(values[field.key]);
    if (parsed === null) {
      errors[field.key] = `${field.label} is required.`;
    } else if (parsed < 0) {
      errors[field.key] = `${field.label} cannot be negative.`;
    } else {
      money[field.key as keyof CalculationInput] = parsed as never;
    }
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

export function CalculatorApp() {
  const [values, setValues] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeCase, setActiveCase] = useState<string | null>(null);

  const summary = useMemo(() => {
    if (!result) {
      return "Enter a client scenario to compare Lender A, B, and C.";
    }

    const winners = result.lenders.filter((lender) =>
      result.bestLenderIds.includes(lender.lenderId),
    );

    if (winners.length === 0) {
      return "No lender can offer a loan on this scenario.";
    }

    return `${winners.map((lender) => lender.lenderName).join(" and ")} ${
      winners.length > 1 ? "offer" : "offers"
    } the highest borrowing power.`;
  }, [result]);

  function updateField(field: keyof FormState, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
    setActiveCase(null);
  }

  async function runCalculation(nextValues = values) {
    const validation = validateForm(nextValues);
    setErrors(validation.errors);

    if (!validation.input) {
      setFormError("Please fix the highlighted fields before calculating.");
      setResult(null);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const nextResult = await calculateBorrowingPower(validation.input);
      setResult(nextResult);
    } catch (error) {
      setResult(null);
      if (error instanceof ApiError) {
        setFormError(error.details.join(" ") || error.message);
      } else {
        setFormError("Something went wrong while calculating this scenario.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function loadCase(caseId: string) {
    const sample = SAMPLE_CASES.find((item) => item.id === caseId);
    if (!sample) {
      return;
    }

    setValues(sample.values);
    setActiveCase(caseId);
    setErrors({});
    await runCalculation(sample.values);
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/10 bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal text-lg font-semibold">
              C
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight">ClearCap</p>
              <p className="text-sm text-white/65">Borrowing power calculator</p>
            </div>
          </div>
          <p className="max-w-xl text-sm leading-6 text-white/70">
            A broker workspace inspired by multi-lender servicing tools: one client
            input, three lender rulebooks, and a clear explanation of the result.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
              Scenario workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
              How much can this client borrow?
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{summary}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_CASES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => void loadCase(sample.id)}
                className={`rounded-full border px-4 py-2 text-left text-sm transition ${
                  activeCase === sample.id
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-white text-ink hover:border-navy/30"
                }`}
              >
                <span className="font-medium">{sample.label}</span>
                <span className="ml-2 text-xs opacity-70">{sample.hint}</span>
              </button>
            ))}
          </div>
        </section>

        {formError ? (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {formError}
          </div>
        ) : null}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
          <ClientForm
            values={values}
            errors={errors}
            submitting={submitting}
            onChange={updateField}
            onSubmit={() => void runCalculation()}
          />
          <ResultsPanel result={result} />
        </div>
      </main>
    </div>
  );
}
