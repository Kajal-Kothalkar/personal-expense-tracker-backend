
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

import { StatutoryRecordsService } from './statutory-records.service';
import { CreateStatutoryRecordDto } from './dto/create-statutory-record.dto';
import { UpdateStatutoryRecordDto } from './dto/update-statutory-record.dto';
import { GetStatutoryRecordsQueryDto } from './dto/get-statutory-records-query.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Statutory Records')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('statutory-records')
export class StatutoryRecordsController {
  constructor(
    private readonly statutoryRecordsService: StatutoryRecordsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a statutory record (PF/ESI)' })
  @ApiBody({ type: CreateStatutoryRecordDto })
  @ApiResponse({ status: 201, description: 'Record created.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  create(
    @Req() req: any,
    @Body() data: CreateStatutoryRecordDto,
  ) {
    return this.statutoryRecordsService.create(req.user.userId, data);
  }

  @Get()
  @ApiOperation({
    summary: 'List statutory records (PF/ESI)',
    description:
      'Filter by type (PF | ESI), month (YYYY-MM), record_month (YYYY-MM-01), and/or startDate/endDate on record_month.',
  })
  @ApiResponse({ status: 200, description: 'Records list returned.' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  findAll(
    @Req() req: any,
    @Query() filters: GetStatutoryRecordsQueryDto,
  ) {
    return this.statutoryRecordsService.findAll(req.user.userId, filters);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'PF/ESI totals summary',
    description:
      'Same filters as list: type, month, record_month, startDate, endDate.',
  })
  @ApiResponse({ status: 200, description: 'Summary returned.' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getSummary(
    @Req() req: any,
    @Query() filters: GetStatutoryRecordsQueryDto,
  ) {
    return this.statutoryRecordsService.getSummary(
      req.user.userId,
      filters,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get statutory record by ID' })
  @ApiParam({ name: 'id', description: 'Record UUID' })
  @ApiResponse({ status: 200, description: 'Record found.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 404, description: 'Record not found.' })
  findById(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.statutoryRecordsService.findById(req.user.userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a statutory record' })
  @ApiParam({ name: 'id', description: 'Record UUID' })
  @ApiBody({ type: UpdateStatutoryRecordDto })
  @ApiResponse({ status: 200, description: 'Record updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  update(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateStatutoryRecordDto,
  ) {
    return this.statutoryRecordsService.update(req.user.userId, id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a statutory record' })
  @ApiParam({ name: 'id', description: 'Record UUID' })
  @ApiResponse({ status: 204, description: 'Record deleted.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  delete(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.statutoryRecordsService.delete(req.user.userId, id);
  }
}