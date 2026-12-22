import { Injectable } from '@nestjs/common';
import { LendersService } from '../lenders/lenders.service.js';
import { calculateBorrowingPower } from './calculator.js';
import type { CalculationInput } from './calculations.schema.js';

@Injectable()
export class CalculationsService {
  constructor(private readonly lendersService: LendersService) {}

  async calculate(input: CalculationInput) {
    return calculateBorrowingPower(input, await this.lendersService.findAll());
  }
}
