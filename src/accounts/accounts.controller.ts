
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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

import { AccountsService } from './accounts.service';
import { InitializeAccountsDto } from './dto/initialize-accounts.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Accounts')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('accounts')
export class AccountsController {
  constructor(
    private readonly accountsService: AccountsService,
  ) {}

  // Initialize accounts
  @Post('initialize')
  @ApiOperation({
    summary: 'Initialize user accounts',
    description: 'Creates the default Salary Account, Savings Account, and Cash Wallet for the authenticated user.',
  })
  @ApiBody({
    type: InitializeAccountsDto,
  })
  @ApiResponse({
    status: 201,
    description: 'Accounts initialized successfully.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized. Invalid or missing access token.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request body.',
  })
  initialize(
    @Req() req: any,
    @Body() data: InitializeAccountsDto,
  ) {
    return this.accountsService.initialize(
      req.user.userId,
      data,
    );
  }

  // Get all accounts
  @Get()
  @ApiOperation({
    summary: 'Get all accounts',
    description: 'Returns all accounts belonging to the authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'Accounts retrieved successfully.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized. Invalid or missing access token.',
  })
  findAll(@Req() req: any) {
    return this.accountsService.findAll(req.user.userId);
  }

  // Get account transaction history
  @Get(':id/transactions')
  @ApiOperation({
    summary: 'Get account transaction history',
    description: 'Returns transactions associated with the specified account.',
  })
  @ApiParam({
    name: 'id',
    description: 'Account UUID',
    example: '0a655575-b2a6-4435-b04b-ac85383fb3d8',
  })
  @ApiResponse({
    status: 200,
    description: 'Account transactions retrieved successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid account UUID.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized. Invalid or missing access token.',
  })
  @ApiResponse({
    status: 404,
    description: 'Account not found.',
  })
  findTransactions(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.accountsService.findTransactions(
      req.user.userId,
      id,
    );
  }

  // Get account by ID
  @Get(':id')
  @ApiOperation({
    summary: 'Get account by ID',
    description: 'Returns details of a specific account belonging to the authenticated user.',
  })
  @ApiParam({
    name: 'id',
    description: 'Account UUID',
    example: '0a655575-b2a6-4435-b04b-ac85383fb3d8',
  })
  @ApiResponse({
    status: 200,
    description: 'Account retrieved successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid account UUID.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized. Invalid or missing access token.',
  })
  @ApiResponse({
    status: 404,
    description: 'Account not found.',
  })
  findById(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.accountsService.findById(
      req.user.userId,
      id,
    );
  }
}
