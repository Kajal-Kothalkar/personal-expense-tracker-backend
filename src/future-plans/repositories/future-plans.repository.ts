import { Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class FuturePlansRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  // Get the user's Salary Account.
  async findSalaryAccount(userId: string) {
    return this.databaseService
      .knex('accounts')
      .where({
        user_id: userId,
        type: 'Salary Account',
      })
      .first();
  }

  // Get all active and archived plans.
  async findAll(userId: string) {
    return this.databaseService
      .knex('future_plans')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .orderBy('id', 'asc');
  }

  // Get one plan belonging to the user.
  async findById(userId: string, planId: string) {
    return this.databaseService
      .knex('future_plans')
      .where({
        id: planId,
        user_id: userId,
      })
      .first();
  }

  // Get a plan inside a database transaction and lock its row.
  async findByIdForUpdate(trx: Knex.Transaction, userId: string, planId: string) {
    return trx('future_plans')
      .where({
        id: planId,
        user_id: userId,
      })
      .forUpdate()
      .first();
  }

  // Lock the Salary Account row.
  async findSalaryAccountForUpdate(trx: Knex.Transaction, userId: string) {
    return trx('accounts')
      .where({
        user_id: userId,
        type: 'Salary Account',
      })
      .forUpdate()
      .first();
  }

  // Calculate the amount reserved across active plans.
  async getActiveReservedAmount(userId: string, trx?: Knex.Transaction) {
    const query = (trx ?? this.databaseService.knex)('future_plans')
      .where({
        user_id: userId,
        is_archived: false,
      })
      .sum({ total: 'saved_amount' })
      .first();

    const result = await query;

    return Number(result?.total ?? 0);
  }

  // Create a new plan.
  async create(userId: string, accountId: string, planData: {
    name: string;
    target_amount: string;
  }) {
    const [plan] = await this.databaseService
      .knex('future_plans')
      .insert({
        user_id: userId,
        account_id: accountId,
        name: planData.name,
        target_amount: planData.target_amount,
        saved_amount: '0.00',
        is_archived: false,
      })
      .returning('*');

    return plan;
  }

  // Update plan details inside a database transaction.
  async update(
    trx: Knex.Transaction,
    userId: string,
    planId: string,
    updateData: {
      name?: string;
      target_amount?: string;
    },
  ) {
    const [plan] = await trx('future_plans')
      .where({
        id: planId,
        user_id: userId,
      })
      .update({
        ...updateData,
        updated_at: trx.fn.now(),
      })
      .returning('*');

    return plan;
  }

  // Update the saved amount after reserve/release.
  async updateSavedAmount(
    trx: Knex.Transaction,
    userId: string,
    planId: string,
    savedAmount: string,
  ) {
    const [plan] = await trx('future_plans')
      .where({
        id: planId,
        user_id: userId,
      })
      .update({
        saved_amount: savedAmount,
        updated_at: trx.fn.now(),
      })
      .returning('*');

    return plan;
  }

  // Archive a plan without erasing its historical saved amount.
  async archive(
    trx: Knex.Transaction,
    userId: string,
    planId: string,
  ) {
    const [plan] = await trx('future_plans')
      .where({
        id: planId,
        user_id: userId,
      })
      .update({
        is_archived: true,
        updated_at: trx.fn.now(),
      })
      .returning('*');

    return plan;
  }

  // Add a reserve/release entry to the transactions table.
  async createTransaction(
    trx: Knex.Transaction,
    data: {
      user_id: string;
      name: string;
      type: 'Future Plan Reserve' | 'Future Plan Release';
      future_plan_id: string;
      amount: string;
      description: string | null;
    },
  ) {
    const [transaction] = await trx('transactions')
      .insert({
        ...data,
        from_account_id: null,
        to_account_id: null,
        transaction_date: new Date().toISOString().slice(0, 10),
        created_at: trx.fn.now(),
        updated_at: trx.fn.now(),
      })
      .returning('*');

    return transaction;
  }

  // Get reserve/release history for one plan.
  async findTransactions(userId: string, planId: string) {
    return this.databaseService
      .knex('transactions')
      .where({
        user_id: userId,
        future_plan_id: planId,
      })
      .orderBy('transaction_date', 'desc')
      .orderBy('created_at', 'desc');
  }
}