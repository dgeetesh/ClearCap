import { z } from 'zod';

const money = (label: string) =>
  z
    .number({ error: `${label} is required and must be a number` })
    .finite({ error: `${label} must be a finite number` })
    .min(0, { error: `${label} cannot be negative` });

export const calculationInputSchema = z.object({
  applicantType: z.enum(['single', 'couple'], {
    error: 'Applicant type must be single or couple',
  }),
  dependants: z
    .number({ error: 'Number of dependants is required and must be a number' })
    .int({ error: 'Number of dependants must be a whole number' })
    .min(0, { error: 'Number of dependants cannot be negative' }),
  netMonthlyIncome: money('Net monthly income'),
  grossAnnualIncome: money('Gross annual income'),
  rentalIncomeMonthly: money('Rental income'),
  declaredLivingExpenses: money('Declared living expenses'),
  existingLoanRepayments: money('Existing loan repayments'),
  existingLoanBalances: money('Existing loan balances'),
  creditCardLimits: money('Total credit card limits'),
  loanTermYears: z
    .number({ error: 'Loan term is required and must be a number' })
    .int({ error: 'Loan term must be a whole number of years' })
    .min(1, { error: 'Loan term must be at least 1 year' })
    .max(40, { error: 'Loan term cannot exceed 40 years' })
    .default(30),
});

export type CalculationInput = z.infer<typeof calculationInputSchema>;
