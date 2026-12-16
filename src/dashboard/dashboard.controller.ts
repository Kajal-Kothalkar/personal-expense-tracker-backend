
import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Dashboard')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get full dashboard payload' })
  @ApiResponse({ status: 200, description: 'Dashboard data returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getDashboard(
    @Req() req: any,
    @Query() query: DashboardQueryDto,
  ) {
    return this.dashboardService.getDashboard(req.user.userId, query);
  }

  @Get('account-summary')
  @ApiOperation({ summary: 'Account balances summary' })
  @ApiResponse({ status: 200, description: 'Account summary returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getAccountSummary(@Req() req: any) {
    return this.dashboardService.getAccountSummary(req.user.userId);
  }

  @Get('income-expense')
  @ApiOperation({ summary: 'Monthly income and expense totals' })
  @ApiResponse({ status: 200, description: 'Income/expense summary returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getIncomeExpenseSummary(
    @Req() req: any,
    @Query() query: DashboardQueryDto,
  ) {
    return this.dashboardService.getIncomeExpenseSummary(
      req.user.userId,
      query,
    );
  }

  @Get('savings-summary')
  @ApiOperation({ summary: 'Savings and account distribution' })
  @ApiResponse({ status: 200, description: 'Savings summary returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getSavingsSummary(@Req() req: any) {
    return this.dashboardService.getSavingsSummary(req.user.userId);
  }

  @Get('budget-summary')
  @ApiOperation({ summary: 'Monthly budget vs spending' })
  @ApiResponse({ status: 200, description: 'Budget summary returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getBudgetSummary(
    @Req() req: any,
    @Query() query: DashboardQueryDto,
  ) {
    return this.dashboardService.getBudgetSummary(req.user.userId, query);
  }

  @Get('future-plans-summary')
  @ApiOperation({ summary: 'Future plans progress summary' })
  @ApiResponse({ status: 200, description: 'Future plans summary returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getFuturePlansSummary(@Req() req: any) {
    return this.dashboardService.getFuturePlansSummary(req.user.userId);
  }

  @Get('recent-transactions')
  @ApiOperation({ summary: 'Recent transactions for dashboard' })
  @ApiResponse({ status: 200, description: 'Recent transactions returned.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  getRecentTransactions(@Req() req: any) {
    return this.dashboardService.getRecentTransactions(req.user.userId);
  }
}