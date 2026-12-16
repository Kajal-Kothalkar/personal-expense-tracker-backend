import { Injectable } from '@nestjs/common';

import { DatabaseService } from '../../database/database.service';

import { InitializeAccountsDto } from '../dto/initialize-accounts.dto';

@Injectable()
export class AccountsRepository {
  constructor(
    private readonly databaseService: DatabaseService,
  ) {}

  // Initialize all three accounts
  async initialize(
    userId: string,
    data: InitializeAccountsDto,
  ) {
    return this.databaseService.knex.transaction(async (trx) => {
      const accounts = await trx('accounts')
        .insert([
          {
            user_id: userId,
            type: 'Salary Account',
            balance: data.salary_account_balance,
          },
          {
            user_id: userId,
            type: 'Savings Account',
            balance: data.savings_account_balance,
          },
          {
            user_id: userId,
            type: 'Cash Wallet',
            balance: data.cash_wallet_balance,
          },
        ])
        .returning([
          'id',
          'type',
          'balance',
          'created_at',
        ]);

      return accounts;
    });
  }

  // Get all accounts of a user
  async findAll(userId: string) {
    return this.databaseService
      .knex('accounts')
      .where({ user_id: userId })
      .select(
        'id',
        'type',
        'balance',
        'created_at',
      )
      .orderBy('created_at', 'asc');
  }

  // Get a particular account
  async findById(userId: string, id: string) {
    return this.databaseService
      .knex('accounts')
      .where({
        id,
        user_id: userId,
      })
      .select(
        'id',
        'type',
        'balance',
        'created_at',
      )
      .first();
  }

  // Get the total amount reserved for Future Plans
  async getReservedAmount(accountId: string) {
    const result = await this.databaseService
      .knex('future_plans')
      .where({
        account_id: accountId,
        is_archived: false,
      })
      .sum({ total_reserved: 'saved_amount' })
      .first();

    return String(result?.total_reserved ?? '0.00');
  }

  // Get transactions associated with an account
  async findTransactions(userId: string, accountId: string) {
    return this.databaseService
      .knex('transactions')
      .where({ user_id: userId })
      .andWhere(function () {
        this.where('from_account_id', accountId)
          .orWhere('to_account_id', accountId);
      })
      .select(
        'id',
        'name',
        'type',
        'from_account_id',
        'to_account_id',
        'amount',
        'description',
        'transaction_date',
        'created_at',
      )
      .orderBy('transaction_date', 'desc')
      .orderBy('created_at', 'desc');
  }
}