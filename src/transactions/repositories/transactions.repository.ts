import { Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class TransactionsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  // Lock all accounts belonging to the user.
  // Every money operation uses this method to serialize balance changes.
  async findAccountsForUpdate(trx: Knex.Transaction, userId: string) {
    return trx('accounts')
      .where({ user_id: userId })
      .orderBy('id', 'asc')
      .forUpdate();
  }

  // Insert a transaction record.
  async create(trx: Knex.Transaction, data: Record<string, any>) {
    const [transaction] = await trx('transactions')
      .insert({
        ...data,
        created_at: trx.fn.now(),
        updated_at: trx.fn.now(),
      })
      .returning('*');

    return transaction;
  }

  // Find one transaction belonging to the user and lock it.
  async findByIdForUpdate(
    trx: Knex.Transaction,
    userId: string,
    transactionId: string,
  ) {
    return trx('transactions')
      .where({
        id: transactionId,
        user_id: userId,
      })
      .forUpdate()
      .first();
  }

  // Find one transaction without locking.
  async findById(userId: string, transactionId: string) {
    return this.databaseService
      .knex('transactions')
      .where({
        id: transactionId,
        user_id: userId,
      })
      .first();
  }

  // Update a transaction.
  async update(
    trx: Knex.Transaction,
    userId: string,
    transactionId: string,
    data: Record<string, any>,
  ) {
    const [transaction] = await trx('transactions')
      .where({
        id: transactionId,
        user_id: userId,
      })
      .update({
        ...data,
        updated_at: trx.fn.now(),
      })
      .returning('*');

    return transaction;
  }

  // Delete a transaction.
  async delete(
    trx: Knex.Transaction,
    userId: string,
    transactionId: string,
  ) {
    return trx('transactions')
      .where({
        id: transactionId,
        user_id: userId,
      })
      .delete();
  }

  // Get filtered transactions with pagination.
  async findAll(
    userId: string,
    filters: {
      type?: string;
      accountId?: string;
      startDate?: string;
      endDate?: string;
      month?: string;
      search?: string;
      page: number;
      limit: number;
      sortBy: string;
      sortOrder: 'asc' | 'desc';
    },
  ) {
    const query = this.databaseService.knex('transactions')
      .where('transactions.user_id', userId);

    if (filters.type) {
      query.where('transactions.type', filters.type);
    }

    if (filters.accountId) {
      query.where(function () {
        this.where('transactions.from_account_id', filters.accountId)
          .orWhere('transactions.to_account_id', filters.accountId);
      });
    }

    if (filters.startDate) {
      query.where(
        'transactions.transaction_date',
        '>=',
        filters.startDate,
      );
    }

    if (filters.endDate) {
      query.where(
        'transactions.transaction_date',
        '<=',
        filters.endDate,
      );
    }

    if (filters.month) {
      query.whereRaw(
        "TO_CHAR(transactions.transaction_date, 'YYYY-MM') = ?",
        [filters.month],
      );
    }

    if (filters.search) {
      query.whereILike(
        'transactions.name',
        `%${filters.search}%`,
      );
    }

    const countQuery = query.clone().clearOrder().count({ total: '*' }).first();

    const totalResult = await countQuery;
    const total = Number(totalResult?.total ?? 0);

    const transactions = await query
      .orderBy(filters.sortBy, filters.sortOrder)
      .limit(filters.limit)
      .offset((filters.page - 1) * filters.limit);

    return {
      data: transactions,
      pagination: {
        total,
        page: filters.page,
        limit: filters.limit,
        totalPages: Math.ceil(total / filters.limit),
      },
    };
  }
}