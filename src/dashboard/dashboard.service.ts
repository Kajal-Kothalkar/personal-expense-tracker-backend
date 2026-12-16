
import {
    BadRequestException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  import { isUUID } from 'class-validator';
  
  import { UsersService } from '../users/users.service';
  import { DashboardRepository } from './repositories/dashboard.repository';
  import { DashboardQueryDto } from './dto/dashboard-query.dto';
  
  @Injectable()
  export class DashboardService {
    constructor(
      private readonly usersService: UsersService,
      private readonly dashboardRepository: DashboardRepository,
    ) {}
  
    // Validate the temporary user ID.
    private async validateUser(userId: string) {
      if (!userId || !isUUID(userId)) {
        throw new BadRequestException(
          'Authenticated user ID must be a valid UUID',
        );
      }
  
      const user = await this.usersService.findById(userId);
  
      if (!user) {
        throw new NotFoundException('User not found');
      }
  
      return user;
    }
  
    // Get the selected month or the current month.
    private getMonthPeriod(month?: string) {
      const now = new Date();
  
      const selectedMonth =
        month ??
        `${now.getFullYear()}-${String(
          now.getMonth() + 1,
        ).padStart(2, '0')}`;
  
      const [year, monthNumber] = selectedMonth
        .split('-')
        .map(Number);
  
      const startDate = `${selectedMonth}-01`;
  
      const nextMonth = new Date(
        Date.UTC(year, monthNumber, 1),
      );
  
      const nextMonthDate = [
        nextMonth.getUTCFullYear(),
        String(nextMonth.getUTCMonth() + 1).padStart(2, '0'),
        '01',
      ].join('-');
  
      return {
        month: selectedMonth,
        startDate,
        nextMonthDate,
      };
    }
  
    // Get account balances and available salary balance.
    private async buildAccountSummary(userId: string) {
      const [accounts, reservedAmount] = await Promise.all([
        this.dashboardRepository.findAccounts(userId),
        this.dashboardRepository.getReservedAmount(userId),
      ]);
  
      const accountBalances = accounts.map((account) => ({
        id: account.id,
        type: account.type,
        balance: Number(account.balance),
      }));
  
      const totalBalance = accountBalances.reduce(
        (total, account) => total + account.balance,
        0,
      );
  
      const salaryAccount = accountBalances.find(
        (account) => account.type === 'Salary Account',
      );
  
      const savingsAccount = accountBalances.find(
        (account) => account.type === 'Savings Account',
      );
  
      const cashWallet = accountBalances.find(
        (account) => account.type === 'Cash Wallet',
      );
  
      const salaryBalance = salaryAccount?.balance ?? 0;
  
      return {
        accounts: accountBalances,
        total_balance: Number(totalBalance.toFixed(2)),
        salary_account_balance: salaryBalance,
        reserved_amount: Number(reservedAmount.toFixed(2)),
        available_salary_balance: Number(
          (salaryBalance - reservedAmount).toFixed(2),
        ),
        savings_account_balance: savingsAccount?.balance ?? 0,
        cash_wallet_balance: cashWallet?.balance ?? 0,
      };
    }
  
    // Get monthly income and expenses.
    private async buildIncomeExpenseSummary(
      userId: string,
      month: string,
    ) {
      const period = this.getMonthPeriod(month);
  
      const totals =
        await this.dashboardRepository.getMonthlyIncomeExpense(
          userId,
          period.startDate,
          period.nextMonthDate,
        );
  
      const netSavings =
        totals.total_income - totals.total_expense;
  
      const expenseBreakdown =
        await this.dashboardRepository.getExpenseBreakdown(
          userId,
          period.startDate,
          period.nextMonthDate,
        );
  
      return {
        month: period.month,
        total_income: Number(totals.total_income.toFixed(2)),
        total_expenses: Number(totals.total_expense.toFixed(2)),
        net_savings: Number(netSavings.toFixed(2)),
        expense_breakdown: expenseBreakdown,
      };
    }
  
    // Get overall account balance distribution.
    // This summary is not affected by the selected month.
    private async buildSavingsSummary(userId: string) {
      const accounts =
        await this.dashboardRepository.findAccounts(userId);
  
      const accountBalances = accounts.map((account) => ({
        account_type: account.type,
        balance: Number(account.balance),
      }));
  
      const totalBalance = accountBalances.reduce(
        (total, account) => total + account.balance,
        0,
      );
  
      return {
        total_balance: Number(totalBalance.toFixed(2)),
        account_distribution: accountBalances.map((account) => ({
          ...account,
          percentage:
            totalBalance > 0
              ? Number(
                  ((account.balance / totalBalance) * 100).toFixed(2),
                )
              : 0,
        })),
      };
    }
  
    // Get the selected month's budget summary.
    private async buildBudgetSummary(
      userId: string,
      month: string,
    ) {
      const period = this.getMonthPeriod(month);
  
      const [budget, totals] = await Promise.all([
        this.dashboardRepository.findApplicableBudget(
          userId,
          period.startDate,
        ),
        this.dashboardRepository.getMonthlyIncomeExpense(
          userId,
          period.startDate,
          period.nextMonthDate,
        ),
      ]);
  
      const budgetAmount = Number(budget?.amount ?? 0);
      const spentAmount = Number(totals.total_expense ?? 0);
  
      // Remaining amount should never be negative.
      const remainingAmount = budget
        ? Math.max(budgetAmount - spentAmount, 0)
        : 0;
  
      // Calculate overspending only when a budget exists.
      const overBudgetAmount = budget
        ? Math.max(spentAmount - budgetAmount, 0)
        : 0;
  
      return {
        month: period.month,
        budget_id: budget?.id ?? null,
        budget_amount: Number(budgetAmount.toFixed(2)),
        spent_amount: Number(spentAmount.toFixed(2)),
        remaining_amount: Number(remainingAmount.toFixed(2)),
        over_budget_amount: Number(overBudgetAmount.toFixed(2)),
        percentage_used:
          budgetAmount > 0
            ? Number(
                ((spentAmount / budgetAmount) * 100).toFixed(2),
              )
            : 0,
        has_budget: Boolean(budget),
      };
    }
  
    // Get future plans summary.
    private async buildFuturePlansSummary(userId: string) {
      const totals =
        await this.dashboardRepository.getFuturePlansSummary(userId);
  
      return {
        total_plans: totals.total_plans,
        total_target: Number(
          totals.total_target_amount.toFixed(2),
        ),
        total_saved: Number(
          totals.total_saved_amount.toFixed(2),
        ),
        remaining_amount: Number(
          totals.total_remaining_amount.toFixed(2),
        ),
      };
    }
  
    // Get recent transactions.
    private async buildRecentTransactions(userId: string) {
      return this.dashboardRepository.findRecentTransactions(userId);
    }
  
    // Get the complete dashboard.
    async getDashboard(
      userId: string,
      query: DashboardQueryDto,
    ) {
      await this.validateUser(userId);
  
      const month = this.getMonthPeriod(query.month).month;
  
      const [
        accountSummary,
        incomeExpenseSummary,
        savingsSummary,
        budgetSummary,
        futurePlansSummary,
        recentTransactions,
      ] = await Promise.all([
        this.buildAccountSummary(userId),
        this.buildIncomeExpenseSummary(userId, month),
        this.buildSavingsSummary(userId),
        this.buildBudgetSummary(userId, month),
        this.buildFuturePlansSummary(userId),
        this.buildRecentTransactions(userId),
      ]);
  
      return {
        selected_month: month,
        account_summary: accountSummary,
        income_expense_summary: incomeExpenseSummary,
        savings_summary: savingsSummary,
        budget_summary: budgetSummary,
        future_plans_summary: futurePlansSummary,
        recent_transactions: recentTransactions,
      };
    }
  
    async getAccountSummary(userId: string) {
      await this.validateUser(userId);
      return this.buildAccountSummary(userId);
    }
  
    async getIncomeExpenseSummary(
      userId: string,
      query: DashboardQueryDto,
    ) {
      await this.validateUser(userId);
  
      const month = this.getMonthPeriod(query.month).month;
  
      return this.buildIncomeExpenseSummary(userId, month);
    }
  
    async getSavingsSummary(userId: string) {
      await this.validateUser(userId);
      return this.buildSavingsSummary(userId);
    }
  
    async getBudgetSummary(
      userId: string,
      query: DashboardQueryDto,
    ) {
      await this.validateUser(userId);
  
      const month = this.getMonthPeriod(query.month).month;
  
      return this.buildBudgetSummary(userId, month);
    }
  
    async getFuturePlansSummary(userId: string) {
      await this.validateUser(userId);
      return this.buildFuturePlansSummary(userId);
    }
  
    async getRecentTransactions(userId: string) {
      await this.validateUser(userId);
      return this.buildRecentTransactions(userId);
    }
  }
  