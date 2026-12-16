
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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

import { FuturePlansService } from './future-plans.service';
import { CreateFuturePlanDto } from './dto/create-future-plan.dto';
import { UpdateFuturePlanDto } from './dto/update-future-plan.dto';
import { FuturePlanAmountDto } from './dto/future-plan-amount.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Future Plans')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('future-plans')
export class FuturePlansController {
  constructor(
    private readonly futurePlansService: FuturePlansService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a future plan (savings goal)' })
  @ApiBody({ type: CreateFuturePlanDto })
  @ApiResponse({ status: 201, description: 'Plan created.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  create(
    @Req() req: any,
    @Body() dto: CreateFuturePlanDto,
  ) {
    return this.futurePlansService.create(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all future plans' })
  @ApiResponse({ status: 200, description: 'Plans list returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  findAll(@Req() req: any) {
    return this.futurePlansService.findAll(req.user.userId);
  }

  @Post(':id/reserve')
  @ApiOperation({ summary: 'Reserve funds toward a plan' })
  @ApiParam({ name: 'id', description: 'Future plan UUID' })
  @ApiBody({ type: FuturePlanAmountDto })
  @ApiResponse({ status: 201, description: 'Funds reserved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Plan not found.' })
  reserve(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FuturePlanAmountDto,
  ) {
    return this.futurePlansService.reserve(req.user.userId, id, dto);
  }

  @Post(':id/archive')
  @ApiOperation({ summary: 'Archive plan without releasing reserved funds' })
  @ApiParam({ name: 'id', description: 'Future plan UUID' })
  @ApiResponse({ status: 201, description: 'Plan archived.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  archive(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.futurePlansService.archiveOnly(req.user.userId, id);
  }

  @Post(':id/release')
  @ApiOperation({ summary: 'Release reserved funds from a plan' })
  @ApiParam({ name: 'id', description: 'Future plan UUID' })
  @ApiBody({ type: FuturePlanAmountDto })
  @ApiResponse({ status: 201, description: 'Funds released.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  release(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FuturePlanAmountDto,
  ) {
    return this.futurePlansService.release(req.user.userId, id, dto);
  }

  @Get(':id/transactions')
  @ApiOperation({ summary: 'Reserve/release history for a plan' })
  @ApiParam({ name: 'id', description: 'Future plan UUID' })
  @ApiResponse({ status: 200, description: 'Plan transactions returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  findTransactions(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.futurePlansService.findTransactions(req.user.userId, id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get future plan by ID' })
  @ApiParam({ name: 'id', description: 'Future plan UUID' })
  @ApiResponse({ status: 200, description: 'Plan found.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Plan not found.' })
  findOne(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.futurePlansService.findOne(req.user.userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a future plan' })
  @ApiParam({ name: 'id', description: 'Future plan UUID' })
  @ApiBody({ type: UpdateFuturePlanDto })
  @ApiResponse({ status: 200, description: 'Plan updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  update(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFuturePlanDto,
  ) {
    return this.futurePlansService.update(req.user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Archive and remove a future plan' })
  @ApiParam({ name: 'id', description: 'Future plan UUID' })
  @ApiResponse({ status: 200, description: 'Plan removed.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  remove(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.futurePlansService.remove(req.user.userId, id);
  }
}