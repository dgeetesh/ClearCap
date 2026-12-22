import { Module } from '@nestjs/common';
import { AiModule } from './ai/ai.module.js';
import { CalculationsModule } from './calculations/calculations.module.js';
import { HealthController } from './health/health.controller.js';
import { LendersModule } from './lenders/lenders.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ScenariosModule } from './scenarios/scenarios.module.js';

@Module({
  imports: [
    PrismaModule,
    LendersModule,
    CalculationsModule,
    ScenariosModule,
    AiModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
