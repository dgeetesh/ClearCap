"use client";

import type { FormState } from "@/lib/types";

type FieldProps = {
  id: keyof FormState;
  label: string;
  hint?: string;
  prefix?: string;
  suffix?: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

function Field({
  id,
  label,
  hint,
  prefix,
  suffix,
  value,
  error,
  onChange,
}: FieldProps) {
  return (
    <label className="block min-w-0" htmlFor={id}>
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <span className="mb-1.5 block min-h-4 text-xs text-muted">{hint ?? "\u00a0"}</span>
      <span
        className={`flex items-center rounded-xl border bg-white px-3 shadow-[0_1px_0_rgba(12,35,64,0.03)] transition focus-within:border-teal focus-within:ring-4 focus-within:ring-teal/10 ${
          error ? "border-danger" : "border-line"
        }`}
      >
        {prefix ? <span className="pr-2 text-sm text-muted">{prefix}</span> : null}
        <input
          id={id}
          name={id}
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full bg-transparent text-sm text-ink outline-none"
        />
        {suffix ? (
          <span className="whitespace-nowrap pl-2 text-xs text-muted">{suffix}</span>
        ) : null}
      </span>
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : null}
    </label>
  );
}

type ClientFormProps = {
  values: FormState;
  errors: Partial<Record<keyof FormState, string>>;
  submitting: boolean;
  onChange: (field: keyof FormState, value: string) => void;
  onSubmit: () => void;
  onReset: () => void;
};

export function ClientForm({
  values,
  errors,
  submitting,
  onChange,
  onSubmit,
  onReset,
}: ClientFormProps) {
  return (
    <form
      className="min-w-0 rounded-[28px] border border-white/70 bg-paper/90 p-5 shadow-[0_20px_50px_rgba(12,35,64,0.08)] backdrop-blur sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
          Client details
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-navy">
          Enter once, compare every lender
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          All amounts are in Australian dollars. The smart calculator applies each
          lender&apos;s own rules.
        </p>
      </div>

      <div className="space-y-6">
        <section>
          <h3 className="mb-3 text-sm font-semibold text-navy">Household</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-sm font-medium text-ink">
                Applicant type
              </legend>
              <span className="mb-1.5 block min-h-4 text-xs text-muted">
                {"\u00a0"}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(["single", "couple"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onChange("applicantType", type)}
                    className={`h-11 rounded-xl border text-sm font-medium capitalize transition ${
                      values.applicantType === type
                        ? "border-navy bg-navy text-white"
                        : "border-line bg-white text-ink hover:border-navy/30"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </fieldset>
            <Field
              id="dependants"
              label="Dependants"
              hint="Whole number"
              value={values.dependants}
              error={errors.dependants}
              onChange={(value) => onChange("dependants", value)}
            />
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-semibold text-navy">Income</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              id="netMonthlyIncome"
              label="Net monthly income"
              hint="After tax, all applicants"
              prefix="$"
              suffix="/ month"
              value={values.netMonthlyIncome}
              error={errors.netMonthlyIncome}
              onChange={(value) => onChange("netMonthlyIncome", value)}
            />
            <Field
              id="grossAnnualIncome"
              label="Gross annual income"
              hint="All applicants"
              prefix="$"
              suffix="/ year"
              value={values.grossAnnualIncome}
              error={errors.grossAnnualIncome}
              onChange={(value) => onChange("grossAnnualIncome", value)}
            />
            <Field
              id="rentalIncomeMonthly"
              label="Rental income"
              hint="Investment properties"
              prefix="$"
              suffix="/ month"
              value={values.rentalIncomeMonthly}
              error={errors.rentalIncomeMonthly}
              onChange={(value) => onChange("rentalIncomeMonthly", value)}
            />
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-semibold text-navy">
            Expenses and commitments
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              id="declaredLivingExpenses"
              label="Declared living expenses"
              prefix="$"
              suffix="/ month"
              value={values.declaredLivingExpenses}
              error={errors.declaredLivingExpenses}
              onChange={(value) => onChange("declaredLivingExpenses", value)}
            />
            <Field
              id="existingLoanRepayments"
              label="Existing loan repayments"
              hint="Car, personal, other home loans"
              prefix="$"
              suffix="/ month"
              value={values.existingLoanRepayments}
              error={errors.existingLoanRepayments}
              onChange={(value) => onChange("existingLoanRepayments", value)}
            />
            <Field
              id="existingLoanBalances"
              label="Existing loan balances"
              prefix="$"
              suffix="total"
              value={values.existingLoanBalances}
              error={errors.existingLoanBalances}
              onChange={(value) => onChange("existingLoanBalances", value)}
            />
            <Field
              id="creditCardLimits"
              label="Total credit card limits"
              prefix="$"
              suffix="total"
              value={values.creditCardLimits}
              error={errors.creditCardLimits}
              onChange={(value) => onChange("creditCardLimits", value)}
            />
            <Field
              id="loanTermYears"
              label="Loan term"
              hint="Default 30 years"
              suffix="years"
              value={values.loanTermYears}
              error={errors.loanTermYears}
              onChange={(value) => onChange("loanTermYears", value)}
            />
          </div>
        </section>
      </div>

      <div className="mt-6 space-y-3">
        <button
          type="submit"
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center rounded-2xl bg-teal text-sm font-semibold text-white shadow-[0_10px_24px_rgba(15,143,130,0.28)] transition hover:bg-[#0d7d72] disabled:cursor-wait disabled:opacity-70"
        >
          {submitting ? "Calculating…" : "Calculate borrowing power"}
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={submitting}
          className="mx-auto flex items-center justify-center gap-1.5 text-sm font-medium text-muted transition hover:text-navy disabled:cursor-wait disabled:opacity-70"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
            <path
              d="M4.4 10a5.6 5.6 0 0 1 9.5-4M15.6 10a5.6 5.6 0 0 1-9.5 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <path
              d="M13.2 3.8h2.6V6.4M6.8 16.2H4.2v-2.6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Reset to example values
        </button>
      </div>
    </form>
  );
}
