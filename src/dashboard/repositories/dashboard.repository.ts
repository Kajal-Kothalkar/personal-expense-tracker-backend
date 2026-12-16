
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

type ExpenseBreakdownRow = {
  name: string;
  amount: string | number;
};

@Injectable()
export class DashboardRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  // Get all accounts belonging to a user
  async findAccounts(userId: string) {
    return this.databaseService
      .knex('accounts')
      .where({ user_id: userId })
      .select('id', 'type', 'balance');
  }

  // Get the total amount reserved in active future plans
  async getReservedAmount(userId: string) {
    const result = await this.databaseService
      .knex('future_plans')
      .where({
        user_id: userId,
        is_archived: false,
      })
      .sum({ reserved_amount: 'saved_amount' })
      .first();

    return Number(result?.reserved_amount ?? 0);
  }

  // Get monthly income and expense totals
  async getMonthlyIncomeExpense(
    userId: string,
    startDate: string,
    nextMonthDate: string,
  ) {
    const result = await this.databaseService
      .knex('transactions')
      .where('user_id', userId)
      .where('transaction_date', '>=', startDate)
      .where('transaction_date', '<', nextMonthDate)
      .select(
        this.databaseService.knex.raw(
          `COALESCE(
            SUM(
              CASE
                WHEN type IN ('Salary', 'Other Income')
                THEN amount
                ELSE 0
              END
            ), 0
          ) AS total_income`,
        ),
        this.databaseService.knex.raw(
          `COALESCE(
            SUM(
              CASE
                WHEN type = 'Expense'
                THEN amount
                ELSE 0
              END
            ), 0
          ) AS total_expense`,
        ),
      )
      .first();

    return {
      total_income: Number(result?.total_income ?? 0),
      total_expense: Number(result?.total_expense ?? 0),
    };
  }

  // Get expense breakdown grouped by transaction name
  async getExpenseBreakdown(
    userId: string,
    startDate: string,
    nextMonthDate: string,
  ) {
    const result = await this.databaseService
      .knex('transactions')
      .where('user_id', userId)
      .where('type', 'Expense')
      .where('transaction_date', '>=', startDate)
      .where('transaction_date', '<', nextMonthDate)
      .select('name')
      .sum({ amount: 'amount' })
      .groupBy('name')
      .orderBy('amount', 'desc');

    return (result as ExpenseBreakdownRow[]).map((item) => ({
      name: item.name,
      amount: Number(item.amount),
    }));
  }

  // Find the budget applicable to a particular month
  async findApplicableBudget(userId: string, monthStart: string) {
    return this.databaseService
      .knex('budgets')
      .where('user_id', userId)
      .where('effective_from', '<=', monthStart)
      .orderBy('effective_from', 'desc')
      .first();
  }

  // Get summary of active future plans
  async getFuturePlansSummary(userId: string) {
    const result = await this.databaseService
      .knex('future_plans')
      .where({
        user_id: userId,
        is_archived: false,
      })
      .select(
        this.databaseService.knex.raw(
          'COUNT(*)::int AS total_plans',
        ),
        this.databaseService.knex.raw(
          'COALESCE(SUM(target_amount), 0) AS total_target_amount',
        ),
        this.databaseService.knex.raw(
          'COALESCE(SUM(saved_amount), 0) AS total_saved_amount',
        ),
        this.databaseService.knex.raw(
          'COALESCE(SUM(target_amount - saved_amount), 0) AS total_remaining_amount',
        ),
      )
      .first();

    return {
      total_plans: Number(result?.total_plans ?? 0),
      total_target_amount: Number(result?.total_target_amount ?? 0),
      total_saved_amount: Number(result?.total_saved_amount ?? 0),
      total_remaining_amount: Number(
        result?.total_remaining_amount ?? 0,
      ),
    };
  }

  // Get the five most recent transactions
  async findRecentTransactions(userId: string) {
    return this.databaseService
      .knex('transactions')
      .where('user_id', userId)
      .select(
        'id',
        'name',
        'type',
        'amount',
        'description',
        'transaction_date',
        'created_at',
      )
      .orderBy('transaction_date', 'desc')
      .orderBy('created_at', 'desc')
      .limit(5);
  }
}
