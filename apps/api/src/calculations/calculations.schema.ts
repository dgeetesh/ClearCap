import { z } from 'zod';

export const MAX_MONEY_AMOUNT = 50_000_000;
export const MAX_DEPENDANTS = 20;

const money = (label: string) =>
  z
    .number({ error: `${label} is required and must be a number` })
    .finite({ error: `${label} must be a finite number` })
    .min(0, { error: `${label} cannot be negative` })
    .max(MAX_MONEY_AMOUNT, {
      error: `${label} cannot exceed $${MAX_MONEY_AMOUNT.toLocaleString('en-AU')}`,
    });

export const calculationInputSchema = z
  .object({
    applicantType: z.enum(['single', 'couple'], {
      error: 'Applicant type must be single or couple',
    }),
    dependants: z
      .number({ error: 'Number of dependants is required and must be a number' })
      .int({ error: 'Number of dependants must be a whole number' })
      .min(0, { error: 'Number of dependants cannot be negative' })
      .max(MAX_DEPENDANTS, {
        error: `Number of dependants cannot exceed ${MAX_DEPENDANTS}`,
      }),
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
  })
  .refine((input) => input.netMonthlyIncome * 12 <= input.grossAnnualIncome, {
    error: 'Net monthly income cannot be higher than gross annual income',
    path: ['netMonthlyIncome'],
  });

export type CalculationInput = z.infer<typeof calculationInputSchema>;
