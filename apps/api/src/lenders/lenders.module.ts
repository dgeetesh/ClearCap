import { Module } from '@nestjs/common';
import { LendersController } from './lenders.controller.js';
import { LendersService } from './lenders.service.js';

@Module({
  controllers: [LendersController],
  providers: [LendersService],
  exports: [LendersService],
})
export class LendersModule {}
