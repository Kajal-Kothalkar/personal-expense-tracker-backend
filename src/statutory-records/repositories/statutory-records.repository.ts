
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { CreateStatutoryRecordDto } from '../dto/create-statutory-record.dto';
import { UpdateStatutoryRecordDto } from '../dto/update-statutory-record.dto';
import { GetStatutoryRecordsQueryDto } from '../dto/get-statutory-records-query.dto';
import { StatutoryRecordType } from '../dto/create-statutory-record.dto';
import type { Knex } from 'knex';

export type StatutoryRecordSummaryRow = {
  type: StatutoryRecordType;
  total_amount: string | number | null;
  record_count: string | number;
};

type StatutoryRecordFilters = Pick<
  GetStatutoryRecordsQueryDto,
  'type' | 'record_month' | 'month' | 'startDate' | 'endDate'
>;

@Injectable()
export class StatutoryRecordsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  /** Plain YYYY-MM-DD — avoids timezone-shifted ISO timestamps in JSON. */
  private recordMonthColumn() {
    return this.databaseService.knex.raw(
      "TO_CHAR(record_month, 'YYYY-MM-DD') as record_month",
    );
  }

  private applyFilters(
    query: Knex.QueryBuilder,
    filters: StatutoryRecordFilters,
  ) {
    if (filters.type) {
      query.where({ type: filters.type });
    }

    if (filters.record_month) {
      query.whereRaw('record_month = ?::date', [filters.record_month]);
    }

    if (filters.month) {
      query.whereRaw("TO_CHAR(record_month, 'YYYY-MM') = ?", [
        filters.month,
      ]);
    }

    if (filters.startDate) {
      query.whereRaw('record_month >= ?::date', [filters.startDate]);
    }

    if (filters.endDate) {
      query.whereRaw('record_month <= ?::date', [filters.endDate]);
    }
  }

  async create(userId: string, data: CreateStatutoryRecordDto) {
    const [row] = await this.databaseService
      .knex('statutory_records')
      .insert({
        user_id: userId,
        type: data.type,
        name: data.name ?? null,
        amount: data.amount,
        record_month: data.record_month,
      })
      .returning('id');

    return this.findById(userId, row.id);
  }

  async findAll(userId: string, filters: GetStatutoryRecordsQueryDto) {
    const query = this.databaseService
      .knex('statutory_records')
      .where({ user_id: userId })
      .select(
        'id',
        'type',
        'name',
        'amount',
        this.recordMonthColumn(),
        'created_at',
        'updated_at',
      )
      .orderBy('record_month', 'desc')
      .orderBy('type', 'asc');

    this.applyFilters(query, filters);

    return query;
  }

  async findById(userId: string, id: string) {
    return this.databaseService
      .knex('statutory_records')
      .where({ id, user_id: userId })
      .select(
        'id',
        'type',
        'name',
        'amount',
        this.recordMonthColumn(),
        'created_at',
        'updated_at',
      )
      .first();
  }

  async update(
    userId: string,
    id: string,
    data: UpdateStatutoryRecordDto,
  ) {
    const updatedCount = await this.databaseService
      .knex('statutory_records')
      .where({ id, user_id: userId })
      .update({
        ...data,
        updated_at: this.databaseService.knex.fn.now(),
      });

    if (updatedCount === 0) {
      return undefined;
    }

    return this.findById(userId, id);
  }

  async delete(userId: string, id: string) {
    return this.databaseService
      .knex('statutory_records')
      .where({ id, user_id: userId })
      .delete();
  }

  async getSummary(
    userId: string,
    filters: StatutoryRecordFilters = {},
  ): Promise<StatutoryRecordSummaryRow[]> {
    const query = this.databaseService
      .knex('statutory_records')
      .where({ user_id: userId });

    this.applyFilters(query, filters);

    return query
      .select('type')
      .sum({ total_amount: 'amount' })
      .count({ record_count: 'id' })
      .groupBy('type');
  }
}
