import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { LENDER_RULES } from '../lenders/lenders.data.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
    await this.seedLendersIfEmpty();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  private async seedLendersIfEmpty() {
    const count = await this.lender.count();
    if (count > 0) {
      return;
    }

    await this.lender.createMany({ data: LENDER_RULES });
  }
}
