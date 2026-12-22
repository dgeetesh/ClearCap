"use client";

import { formatAud, formatAudCents, formatPercent } from "@/lib/format";
import type { CalculationResult, LenderCalculation } from "@/lib/types";

function limitLabel(lender: LenderCalculation): string {
  if (lender.surplusIsZeroOrNegative) {
    return "Servicing · negative surplus";
  }

  return lender.limitApplied === "dti" ? "DTI" : "Servicing";
}

export function ResultsPanel({ result }: { result: CalculationResult | null }) {
  if (!result) {
    return (
      <section className="flex min-h-[420px] flex-col justify-between rounded-[28px] border border-dashed border-line bg-white/70 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
            Lender comparison
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy">
            Results appear here
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted">
            Load a reference case or enter a client, then calculate. Each lender
            uses its own rate, rental shading, expense floor, and DTI cap.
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

  return (
    <section className="space-y-4">
      <div className="overflow-hidden rounded-[28px] border border-white/70 bg-paper/90 shadow-[0_20px_50px_rgba(12,35,64,0.08)]">
        <div className="flex flex-col gap-2 border-b border-line px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
              Lender comparison
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-navy">
              Borrowing power by lender
            </h2>
          </div>
          <p className="text-sm text-muted">
            Repayments use the product rate, without the assessment buffer.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-sand/80 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold sm:px-6">Lender</th>
                <th className="px-5 py-3 font-semibold">Max borrowing</th>
                <th className="px-5 py-3 font-semibold">Monthly repayment</th>
                <th className="px-5 py-3 font-semibold">Limit applied</th>
                <th className="px-5 py-3 font-semibold sm:px-6">Product rate</th>
              </tr>
            </thead>
            <tbody>
              {result.lenders.map((lender) => {
                const featured = result.bestLenderIds.includes(lender.lenderId);

                return (
                  <tr
                    key={lender.lenderId}
                    className={`border-t border-line ${
                      featured ? "bg-teal-soft/80" : "bg-white"
                    }`}
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-navy sm:px-6">
                      <span className="inline-flex items-center gap-2">
                        {lender.lenderName}
                        {featured ? (
                          <span className="rounded-full bg-teal px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            Highest
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-base font-semibold text-navy">
                      {formatAud(lender.maximumBorrowing)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      {formatAudCents(lender.monthlyRepayment)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      {limitLabel(lender)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                      {formatPercent(lender.interestRatePercent)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_20px_50px_rgba(12,35,64,0.06)]">
        <div className="border-b border-line px-5 py-4 sm:px-6">
          <h3 className="text-lg font-semibold text-navy">Why the numbers differ</h3>
          <p className="mt-1 text-sm text-muted">
            Expenses used, monthly surplus, and both limits for each lender.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-sand/80 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold sm:px-6">Lender</th>
                <th className="px-5 py-3 font-semibold">Expenses used</th>
                <th className="px-5 py-3 font-semibold">Monthly surplus</th>
                <th className="px-5 py-3 font-semibold">Servicing limit</th>
                <th className="px-5 py-3 font-semibold">DTI limit</th>
                <th className="px-5 py-3 font-semibold sm:px-6">Assessment rate</th>
              </tr>
            </thead>
            <tbody>
              {result.lenders.map((lender) => (
                <tr key={lender.lenderId} className="border-t border-line">
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-navy sm:px-6">
                    {lender.lenderName}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    {formatAudCents(lender.livingExpensesUsed)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    {formatAudCents(lender.monthlySurplus)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    {formatAud(Math.floor(lender.servicingLimit))}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    {formatAud(lender.dtiLimit)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 sm:px-6">
                    {formatPercent(lender.assessmentRatePercent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
