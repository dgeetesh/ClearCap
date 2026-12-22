import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CalculationsService } from '../calculations/calculations.service.js';
import type { CalculationInput } from '../calculations/calculations.schema.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SaveScenarioInput } from './scenarios.schema.js';

@Injectable()
export class ScenariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly calculationsService: CalculationsService,
  ) {}

  async findAll() {
    const scenarios = await this.prisma.scenario.findMany({
      orderBy: { updatedAt: 'desc' },
    });

    return scenarios.map((scenario) => this.toResponse(scenario));
  }

  async findOne(id: string) {
    const scenario = await this.prisma.scenario.findUnique({ where: { id } });
    if (!scenario) {
      throw new NotFoundException('Scenario not found');
    }

    return this.toResponse(scenario);
  }

  async create(payload: SaveScenarioInput) {
    const results = await this.calculationsService.calculate(payload.inputs);
    const scenario = await this.prisma.scenario.create({
      data: {
        name: payload.name,
        inputs: payload.inputs as Prisma.InputJsonValue,
        results: results as Prisma.InputJsonValue,
      },
    });

    return this.toResponse(scenario);
  }

  async update(id: string, payload: SaveScenarioInput) {
    await this.findOne(id);
    const results = await this.calculationsService.calculate(payload.inputs);
    const scenario = await this.prisma.scenario.update({
      where: { id },
      data: {
        name: payload.name,
        inputs: payload.inputs as Prisma.InputJsonValue,
        results: results as Prisma.InputJsonValue,
      },
    });

    return this.toResponse(scenario);
  }

  async recalculate(id: string) {
    const existing = await this.findOne(id);
    return this.update(id, {
      name: existing.name,
      inputs: existing.inputs,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.scenario.delete({ where: { id } });
    return { id };
  }

  private toResponse(scenario: {
    id: string;
    name: string;
    inputs: Prisma.JsonValue;
    results: Prisma.JsonValue;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: scenario.id,
      name: scenario.name,
      inputs: scenario.inputs as CalculationInput,
      results: scenario.results,
      createdAt: scenario.createdAt,
      updatedAt: scenario.updatedAt,
    };
  }
}
