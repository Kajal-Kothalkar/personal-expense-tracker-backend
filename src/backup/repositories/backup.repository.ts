
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

type BackupRecord = Record<string, unknown>;

@Injectable()
export class BackupRepository {
  constructor(
    private readonly databaseService: DatabaseService,
  ) {}

  // Export all financial data belonging to a user.
  async exportUserData(userId: string) {
    const knex = this.databaseService.knex;

    const [
      accounts,
      futurePlans,
      transactions,
      statutoryRecords,
      budgets,
    ] = await Promise.all([
      knex('accounts')
        .where({ user_id: userId })
        .select(
          'id',
          'type',
          'balance',
          'created_at',
        ),

      knex('future_plans')
        .where({ user_id: userId })
        .select(
          'id',
          'account_id',
          'name',
          'target_amount',
          'saved_amount',
          'is_archived',
          'created_at',
          'updated_at',
        ),

      knex('transactions')
        .where({ user_id: userId })
        .select(
          'id',
          'name',
          'type',
          'from_account_id',
          'to_account_id',
          'future_plan_id',
          'amount',
          'description',
          'transaction_date',
          'created_at',
          'updated_at',
        ),

      knex('statutory_records')
        .where({ user_id: userId })
        .select(
          'id',
          'type',
          'name',
          'amount',
          'record_month',
          'created_at',
          'updated_at',
        ),

      knex('budgets')
        .where({ user_id: userId })
        .select(
          'id',
          'amount',
          'effective_from',
          'created_at',
          'updated_at',
        ),
    ]);

    return {
      accounts,
      future_plans: futurePlans,
      transactions,
      statutory_records: statutoryRecords,
      budgets,
    };
  }

  // Keep only the allowed columns and assign the current user's ID.
  private prepareRows(
    rows: BackupRecord[],
    columns: string[],
    userId: string,
  ) {
    return rows.map((row) => {
      const restoredRow: BackupRecord = {
        user_id: userId,
      };

      for (const column of columns) {
        if (row[column] !== undefined) {
          restoredRow[column] = row[column];
        }
      }

      return restoredRow;
    });
  }

  // Replace existing financial data with backup data.
  async restoreUserData(
    userId: string,
    data: {
      accounts: BackupRecord[];
      future_plans: BackupRecord[];
      transactions: BackupRecord[];
      statutory_records: BackupRecord[];
      budgets: BackupRecord[];
    },
  ) {
    return this.databaseService.knex.transaction(
      async (trx) => {
        // 1. Delete existing records in foreign-key-safe order.
        await trx('transactions')
          .where({ user_id: userId })
          .del();

        await trx('future_plans')
          .where({ user_id: userId })
          .del();

        await trx('statutory_records')
          .where({ user_id: userId })
          .del();

        await trx('budgets')
          .where({ user_id: userId })
          .del();

        await trx('accounts')
          .where({ user_id: userId })
          .del();

        // 2. Prepare restored records.
        const accounts = this.prepareRows(
          data.accounts,
          ['id', 'type', 'balance', 'created_at'],
          userId,
        );

        const futurePlans = this.prepareRows(
          data.future_plans,
          [
            'id',
            'account_id',
            'name',
            'target_amount',
            'saved_amount',
            'is_archived',
            'created_at',
            'updated_at',
          ],
          userId,
        );

        const transactions = this.prepareRows(
          data.transactions,
          [
            'id',
            'name',
            'type',
            'from_account_id',
            'to_account_id',
            'future_plan_id',
            'amount',
            'description',
            'transaction_date',
            'created_at',
            'updated_at',
          ],
          userId,
        );

        const statutoryRecords = this.prepareRows(
          data.statutory_records,
          [
            'id',
            'type',
            'name',
            'amount',
            'record_month',
            'created_at',
            'updated_at',
          ],
          userId,
        );

        const budgets = this.prepareRows(
          data.budgets,
          [
            'id',
            'amount',
            'effective_from',
            'created_at',
            'updated_at',
          ],
          userId,
        );

        // 3. Insert in foreign-key-safe order.
        if (accounts.length > 0) {
          await trx('accounts').insert(accounts);
        }

        if (futurePlans.length > 0) {
          await trx('future_plans').insert(futurePlans);
        }

        if (transactions.length > 0) {
          await trx('transactions').insert(transactions);
        }

        if (statutoryRecords.length > 0) {
          await trx('statutory_records').insert(
            statutoryRecords,
          );
        }

        if (budgets.length > 0) {
          await trx('budgets').insert(budgets);
        }

        return {
          accounts: accounts.length,
          future_plans: futurePlans.length,
          transactions: transactions.length,
          statutory_records: statutoryRecords.length,
          budgets: budgets.length,
        };
      },
    );
  }
}
