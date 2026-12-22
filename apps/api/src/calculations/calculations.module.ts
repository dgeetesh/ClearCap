import { Module } from '@nestjs/common';
import { LendersModule } from '../lenders/lenders.module.js';
import { CalculationsController } from './calculations.controller.js';
import { CalculationsService } from './calculations.service.js';

@Module({
  imports: [LendersModule],
  controllers: [CalculationsController],
  providers: [CalculationsService],
  exports: [CalculationsService],
})
export class CalculationsModule {}
