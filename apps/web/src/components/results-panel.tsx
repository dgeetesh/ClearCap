"use client";

import { exportComparisonPdf } from "@/lib/export-pdf";
import { formatAud, formatAudCents, formatPercent } from "@/lib/format";
import type { CalculationResult, LenderCalculation } from "@/lib/types";

function limitLabel(lender: LenderCalculation): string {
  if (lender.monthlySurplus < 0) {
    return "Servicing (negative surplus)";
  }

  if (lender.monthlySurplus === 0) {
    return "Servicing (zero surplus)";
  }

  return lender.limitApplied === "dti" ? "DTI" : "Servicing";
}

function limitTone(lender: LenderCalculation): string {
  if (lender.monthlySurplus <= 0) {
    return "bg-danger-soft text-danger";
  }

  if (lender.limitApplied === "dti") {
    return "bg-[#fff4d6] text-[#9a6b12]";
  }

  return "bg-[#e8f0ff] text-[#2b5ea8]";
}

function highestAmount(result: CalculationResult): number {
  return Math.max(...result.lenders.map((lender) => lender.maximumBorrowing), 0);
}

function winnerLabel(result: CalculationResult): string {
  const winners = result.lenders
    .filter((lender) => result.bestLenderIds.includes(lender.lenderId))
    .map((lender) => lender.lenderName);

  if (winners.length === 0) {
    return "No borrowing capacity across lenders";
  }

  if (winners.length === 1) {
    return `Highest: ${winners[0]}`;
  }

  return `Highest: ${winners.slice(0, -1).join(", ")} & ${winners.at(-1)}`;
}

function BreakdownRow({
  label,
  value,
  hint,
  emphasize = false,
  negative = false,
}: {
  label: string;
  value: string;
  hint?: string;
  emphasize?: boolean;
  negative?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <div>
        <p className={emphasize ? "font-medium text-navy" : "text-muted"}>{label}</p>
        {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      </div>
      <p
        className={`shrink-0 text-right font-medium ${
          negative ? "text-danger" : emphasize ? "text-teal" : "text-ink"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function CheckCircleIcon() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-teal text-white"
    >
      <svg viewBox="0 0 16 16" className="h-2.5 w-2.5">
        <path
          d="M3.6 8.2 6.4 11l6-6.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function AchievementIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path
        d="M6.2 3.5h7.6v2.1c0 2.4-1.6 4.4-3.8 4.9-2.2-.5-3.8-2.5-3.8-4.9V3.5Z"
        fill="currentColor"
      />
      <path
        d="M6.2 4.4H4.4A1.9 1.9 0 0 0 4.4 8h1.1M13.8 4.4h1.8A1.9 1.9 0 0 1 15.6 8h-1.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M10 10.6v2.2M7.4 16.5h5.2M8.2 12.8h3.6v1.6c0 .7-.6 1.2-1.2 1.2h-1.2c-.6 0-1.2-.5-1.2-1.2v-1.6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CapacityBadge({ blocked }: { blocked: boolean }) {
  return (
    <p
      className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium ${
        blocked
          ? "border-danger/20 bg-danger-soft text-danger"
          : "border-teal/20 bg-teal-soft text-teal"
      }`}
    >
      {blocked ? (
        <span aria-hidden="true" className="text-base leading-none">
          !
        </span>
      ) : null}
      {blocked ? "No borrowing capacity across lenders" : null}
    </p>
  );
}

const EMPTY_LENDERS = ["Lender A", "Lender B", "Lender C"];

function BlockedResults() {
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[28px] border border-white/70 bg-paper/90 px-5 py-5 shadow-[0_20px_50px_rgba(12,35,64,0.08)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            Maximum borrowing power
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
            {formatAud(0)}
          </p>
        </div>
        <CapacityBadge blocked />
      </div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr))]">
        {EMPTY_LENDERS.map((name) => (
          <article
            key={name}
            className="rounded-[24px] border border-line bg-white p-5 shadow-[0_16px_40px_rgba(12,35,64,0.06)]"
          >
            <h3 className="text-lg font-semibold text-navy">{name}</h3>
            <p className="mt-4 text-xs text-muted">Max borrowing</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight text-navy">
              {formatAud(0)}
            </p>
            <p className="mt-3 text-xs text-muted">Est. monthly repayment</p>
            <p className="text-base font-semibold text-navy">{formatAudCents(0)}/mo</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ResultsPanel({
  result,
  scenarioName,
  blocked = false,
  stale = false,
}: {
  result: CalculationResult | null;
  scenarioName?: string;
  blocked?: boolean;
  stale?: boolean;
}) {
  if (!result && blocked) {
    return <BlockedResults />;
  }

  if (!result) {
    return (
      <section className="flex min-h-[420px] flex-col justify-between rounded-[28px] border border-dashed border-line bg-white/70 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
            Lender comparison
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy">
            {stale ? "Calculate again to update results" : "Results appear here"}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted">
            {stale
              ? "The form changed after the last calculation, so the previous lender amounts are no longer shown."
              : "Load a reference case or enter a client, then calculate. Each lender uses its own rate, rental shading, expense floor, and DTI cap."}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {["Lender A", "Lender B", "Lender C"].map((name) => (
            <div
              key={name}
              className="rounded-2xl border border-line bg-sand/70 px-4 py-5 text-sm text-muted"
            >
              {name}
            </div>
          ))}
        </div>
      </section>
    );
  }

  const noCapacity = highestAmount(result) === 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[28px] border border-white/70 bg-paper/90 px-5 py-5 shadow-[0_20px_50px_rgba(12,35,64,0.08)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            Maximum borrowing power
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
            {formatAud(highestAmount(result))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {noCapacity ? (
            <CapacityBadge blocked />
          ) : (
            <p className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border border-teal/20 bg-teal-soft px-3 py-1.5 text-sm font-medium text-teal">
              <AchievementIcon />
              {winnerLabel(result)}
            </p>
          )}
          <button
            type="button"
            onClick={() => exportComparisonPdf(result, scenarioName)}
            className="inline-flex h-9 items-center justify-center rounded-full border border-navy/15 bg-white px-3 text-sm font-medium text-navy transition hover:border-navy/40"
          >
            Export PDF
          </button>
        </div>
      </div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr))]">
        {result.lenders.map((lender) => {
          const featured = result.bestLenderIds.includes(lender.lenderId);

          return (
            <article
              key={lender.lenderId}
              className={`rounded-[24px] border bg-white p-5 shadow-[0_16px_40px_rgba(12,35,64,0.06)] ${
                featured ? "border-teal ring-2 ring-teal/15" : "border-line"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-navy">
                    {lender.lenderName}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    Rate {formatPercent(lender.interestRatePercent)} (assessed at{" "}
                    {formatPercent(lender.assessmentRatePercent)})
                  </p>
                </div>
                {featured ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-teal/20 bg-teal-soft py-1 pl-1 pr-2.5 text-[11px] font-semibold text-teal">
                    <CheckCircleIcon />
                    Best Offer
                  </span>
                ) : null}
              </div>

              <div className="mt-4">
                <p className="whitespace-nowrap text-xs text-muted">Max borrowing</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-navy">
                  {formatAud(lender.maximumBorrowing)}
                </p>
                <span
                  className={`mt-2 inline-flex w-fit max-w-full items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${limitTone(lender)}`}
                >
                  {limitLabel(lender)}
                </span>
              </div>

              <p className="mt-3 text-xs text-muted">Est. monthly repayment</p>
              <p className="text-base font-semibold text-navy">
                {formatAudCents(lender.monthlyRepayment)}/mo
              </p>

              <div className="mt-4 space-y-2.5 border-t border-line pt-4">
                <BreakdownRow
                  label="Living expenses used"
                  hint={`min ${formatAud(lender.minimumLivingExpenses)}`}
                  value={`${formatAud(lender.livingExpensesUsed)}/mo`}
                />
                <BreakdownRow
                  label="Counted rental income"
                  value={`${formatAud(lender.countedRentalIncome)}/mo`}
                />
                <BreakdownRow
                  label="Credit card commitment"
                  value={`-${formatAud(lender.creditCardCommitment)}/mo`}
                />
                <BreakdownRow
                  label="Monthly surplus"
                  value={formatAudCents(lender.monthlySurplus)}
                  emphasize={lender.monthlySurplus > 0}
                  negative={lender.monthlySurplus < 0}
                />
                <BreakdownRow
                  label="Servicing limit"
                  value={formatAud(Math.floor(lender.servicingLimit))}
                />
                <BreakdownRow
                  label="DTI limit"
                  value={formatAud(lender.dtiLimit)}
                />
              </div>
            </article>
          );
        })}
      </div>

      <p className="px-1 text-xs leading-5 text-muted">
        Repayments use the product rate, without the assessment buffer. Maximum
        borrowing is the lower of the servicing and DTI limits, rounded down to
        the nearest $1,000.
      </p>
    </section>
  );
}
