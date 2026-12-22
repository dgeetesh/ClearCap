import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LenderRules } from './lender.types.js';

@Injectable()
export class LendersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<LenderRules[]> {
    const lenders = await this.prisma.lender.findMany({
      orderBy: { name: 'asc' },
    });

    return lenders.map((lender) => ({
      id: lender.id,
      name: lender.name,
      interestRatePercent: lender.interestRatePercent,
      assessmentBufferPercent: lender.assessmentBufferPercent,
      rentalIncomeShare: lender.rentalIncomeShare,
      creditCardCommitmentRate: lender.creditCardCommitmentRate,
      minLivingExpensesSingle: lender.minLivingExpensesSingle,
      minLivingExpensesCouple: lender.minLivingExpensesCouple,
      extraMinPerDependant: lender.extraMinPerDependant,
      maxDebtToIncome: lender.maxDebtToIncome,
    }));
  }
}
