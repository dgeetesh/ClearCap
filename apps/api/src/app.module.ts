import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller.js';
import { LendersModule } from './lenders/lenders.module.js';
import { CalculationsModule } from './calculations/calculations.module.js';

@Module({
  imports: [LendersModule, CalculationsModule],
  controllers: [HealthController],
})
export class AppModule {}
