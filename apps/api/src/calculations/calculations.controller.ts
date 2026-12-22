import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CalculationsService } from './calculations.service.js';
import {
  calculationInputSchema,
  type CalculationInput,
} from './calculations.schema.js';

@Controller('calculations')
export class CalculationsController {
  constructor(private readonly calculationsService: CalculationsService) {}

  @Post()
  @HttpCode(200)
  calculate(@Body({ schema: calculationInputSchema }) input: CalculationInput) {
    return this.calculationsService.calculate(input);
  }
}
