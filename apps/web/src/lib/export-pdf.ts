import { jsPDF } from "jspdf";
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

function winnerLabel(result: CalculationResult): string {
  const winners = result.lenders
    .filter((lender) => result.bestLenderIds.includes(lender.lenderId))
    .map((lender) => lender.lenderName);

  if (winners.length === 0) {
    return "No borrowing capacity across lenders";
  }

  if (winners.length === 1) {
    return winners[0] ?? "No lender can offer a loan";
  }

  return `${winners.slice(0, -1).join(", ")} and ${winners.at(-1)}`;
}

export function exportComparisonPdf(
  result: CalculationResult,
  scenarioName?: string,
): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 48;

  const write = (text: string, size = 11, color: [number, number, number] = [20, 32, 51]) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
    doc.text(lines, margin, y);
    y += lines.length * (size + 4);
  };

  doc.setFillColor(12, 35, 64);
  doc.rect(0, 0, pageWidth, 72, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("ClearCap scenario comparison", margin, 36);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(scenarioName?.trim() || "Current client scenario", margin, 56);

  y = 100;
  write("Client inputs", 13, [12, 35, 64]);
  y += 4;

  const inputs = result.inputs;
  const inputRows = [
    ["Applicant type", inputs.applicantType],
    ["Dependants", String(inputs.dependants)],
    ["Net monthly income", formatAud(inputs.netMonthlyIncome)],
    ["Gross annual income", formatAud(inputs.grossAnnualIncome)],
    ["Rental income", `${formatAud(inputs.rentalIncomeMonthly)} / month`],
    ["Declared living expenses", `${formatAud(inputs.declaredLivingExpenses)} / month`],
    ["Existing loan repayments", `${formatAud(inputs.existingLoanRepayments)} / month`],
    ["Existing loan balances", formatAud(inputs.existingLoanBalances)],
    ["Credit card limits", formatAud(inputs.creditCardLimits)],
    ["Loan term", `${inputs.loanTermYears} years`],
  ];

  for (const [label, value] of inputRows) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(93, 107, 124);
    doc.text(label, margin, y);
    doc.setTextColor(20, 32, 51);
    doc.text(value, margin + 220, y);
    y += 16;
  }

  y += 12;
  const highest = Math.max(...result.lenders.map((lender) => lender.maximumBorrowing), 0);
  write(`Maximum borrowing power: ${formatAud(highest)}`, 13, [12, 35, 64]);
  write(`Highest lender: ${winnerLabel(result)}`, 11, [15, 143, 130]);
  y += 8;

  for (const lender of result.lenders) {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }

    write(
      `${lender.lenderName}${result.bestLenderIds.includes(lender.lenderId) ? "  ·  Best Offer" : ""}`,
      13,
      [12, 35, 64],
    );
    write(
      `Rate ${formatPercent(lender.interestRatePercent)} (assessed at ${formatPercent(lender.assessmentRatePercent)})`,
      10,
      [93, 107, 124],
    );
    write(`Maximum borrowing: ${formatAud(lender.maximumBorrowing)}`, 11);
    write(`Limit applied: ${limitLabel(lender)}`, 11);
    write(`Estimated monthly repayment: ${formatAudCents(lender.monthlyRepayment)}`, 11);
    write(
      `Living expenses used: ${formatAud(lender.livingExpensesUsed)} / month (minimum ${formatAud(lender.minimumLivingExpenses)})`,
      10,
    );
    write(`Counted rental income: ${formatAud(lender.countedRentalIncome)} / month`, 10);
    write(`Credit card commitment: -${formatAud(lender.creditCardCommitment)} / month`, 10);
    write(`Monthly surplus: ${formatAudCents(lender.monthlySurplus)}`, 10);
    write(`Servicing limit: ${formatAud(Math.floor(lender.servicingLimit))}`, 10);
    write(`DTI limit: ${formatAud(lender.dtiLimit)}`, 10);
    y += 10;
  }

  write(
    "Repayments use the product rate, without the assessment buffer. Maximum borrowing is the lower of the servicing and DTI limits, rounded down to the nearest $1,000.",
    9,
    [93, 107, 124],
  );

  const safeName = (scenarioName?.trim() || "clearcap-scenario")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`${safeName || "clearcap-scenario"}-comparison.pdf`);
}
