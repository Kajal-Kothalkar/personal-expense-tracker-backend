
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { BudgetsService } from './budgets.service';

import { CreateBudgetDto } from './dto/create-budget.dto';
import { UpdateBudgetDto } from './dto/update-budget.dto';
import { GetBudgetsQueryDto } from './dto/get-budgets-query.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Budgets')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('budgets')
export class BudgetsController {
  constructor(
    private readonly budgetsService: BudgetsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a monthly budget' })
  @ApiBody({ type: CreateBudgetDto })
  @ApiResponse({ status: 201, description: 'Budget created.' })
  @ApiResponse({ status: 400, description: 'Validation error.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  create(
    @Req() req: any,
    @Body() data: CreateBudgetDto,
  ) {
    return this.budgetsService.create(req.user.userId, data);
  }

  @Get('current')
  @ApiOperation({ summary: 'Get budget for the current month' })
  @ApiResponse({ status: 200, description: 'Current budget returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getCurrent(@Req() req: any) {
    return this.budgetsService.getCurrent(req.user.userId);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get budget summary with optional month filter' })
  @ApiResponse({ status: 200, description: 'Budget summary returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getSummary(
    @Req() req: any,
    @Query() filters: GetBudgetsQueryDto,
  ) {
    return this.budgetsService.getSummary(req.user.userId, filters);
  }

  @Get()
  @ApiOperation({ summary: 'List all budgets' })
  @ApiResponse({ status: 200, description: 'Budgets list returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  findAll(@Req() req: any) {
    return this.budgetsService.findAll(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get budget by ID' })
  @ApiParam({ name: 'id', description: 'Budget UUID' })
  @ApiResponse({ status: 200, description: 'Budget found.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Budget not found.' })
  findById(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.budgetsService.findById(req.user.userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a budget' })
  @ApiParam({ name: 'id', description: 'Budget UUID' })
  @ApiBody({ type: UpdateBudgetDto })
  @ApiResponse({ status: 200, description: 'Budget updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Budget not found.' })
  update(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateBudgetDto,
  ) {
    return this.budgetsService.update(req.user.userId, id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a budget' })
  @ApiParam({ name: 'id', description: 'Budget UUID' })
  @ApiResponse({ status: 204, description: 'Budget deleted.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Budget not found.' })
  delete(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.budgetsService.delete(req.user.userId, id);
  }
}