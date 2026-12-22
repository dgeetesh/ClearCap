import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  saveScenarioSchema,
  updateScenarioSchema,
  type SaveScenarioInput,
} from './scenarios.schema.js';
import { ScenariosService } from './scenarios.service.js';

@Controller('scenarios')
export class ScenariosController {
  constructor(private readonly scenariosService: ScenariosService) {}

  @Get()
  findAll() {
    return this.scenariosService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.scenariosService.findOne(id);
  }

  @Post()
  create(@Body({ schema: saveScenarioSchema }) body: SaveScenarioInput) {
    return this.scenariosService.create(body);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body({ schema: updateScenarioSchema }) body: SaveScenarioInput,
  ) {
    return this.scenariosService.update(id, body);
  }

  @Post(':id/recalculate')
  recalculate(@Param('id') id: string) {
    return this.scenariosService.recalculate(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.scenariosService.remove(id);
  }
}
