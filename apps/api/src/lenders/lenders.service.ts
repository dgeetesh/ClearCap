import { Injectable } from '@nestjs/common';
import { LENDER_RULES } from './lenders.data.js';
import type { LenderRules } from './lender.types.js';

@Injectable()
export class LendersService {
  findAll(): LenderRules[] {
    return LENDER_RULES;
  }
}
