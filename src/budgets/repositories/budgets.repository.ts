import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

import { CreateBudgetDto } from '../dto/create-budget.dto';
import { UpdateBudgetDto } from '../dto/update-budget.dto';

@Injectable()
export class BudgetsRepository {
  constructor(
    private readonly databaseService: DatabaseService,
  ) {}

  // Create a budget
  async create(userId: string, data: CreateBudgetDto) {
    const [budget] = await this.databaseService
      .knex('budgets')
      .insert({
        user_id: userId,
        amount: data.amount,
        effective_from: data.effective_from,
      })
      .returning([
        'id',
        'amount',
        'effective_from',
        'created_at',
        'updated_at',
      ]);

    return budget;
  }

  // Find the budget applicable to a particular month
  async findApplicableBudget(userId: string, month: string) {
    return this.databaseService
      .knex('budgets')
      .where({ user_id: userId })
      .where('effective_from', '<=', month)
      .orderBy('effective_from', 'desc')
      .first();
  }

  // Get all budget records
  async findAll(userId: string) {
    return this.databaseService
      .knex('budgets')
      .where({ user_id: userId })
      .select(
        'id',
        'amount',
        'effective_from',
        'created_at',
        'updated_at',
      )
      .orderBy('effective_from', 'desc');
  }

  // Find a budget using its ID
  async findById(userId: string, id: string) {
    return this.databaseService
      .knex('budgets')
      .where({ id, user_id: userId })
      .select(
        'id',
        'amount',
        'effective_from',
        'created_at',
        'updated_at',
      )
      .first();
  }

  // Update a budget
  async update(
    userId: string,
    id: string,
    data: UpdateBudgetDto,
  ) {
    const [budget] = await this.databaseService
      .knex('budgets')
      .where({ id, user_id: userId })
      .update({
        ...data,
        updated_at: this.databaseService.knex.fn.now(),
      })
      .returning([
        'id',
        'amount',
        'effective_from',
        'created_at',
        'updated_at',
      ]);

    return budget;
  }

  // Delete a budget
  async delete(userId: string, id: string) {
    return this.databaseService
      .knex('budgets')
      .where({ id, user_id: userId })
      .delete();
  }

  // Calculate total expenses for a particular month
  async getMonthlyExpenses(userId: string, month: string) {
    const nextMonth = new Date(`${month}T00:00:00.000Z`);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);

    const nextMonthDate = nextMonth.toISOString().slice(0, 10);

    const result = await this.databaseService
      .knex('transactions')
      .where({ user_id: userId, type: 'Expense' })
      .where('transaction_date', '>=', month)
      .where('transaction_date', '<', nextMonthDate)
      .sum({ total_spent: 'amount' })
      .first();

    return String(result?.total_spent ?? '0.00');
  }
}