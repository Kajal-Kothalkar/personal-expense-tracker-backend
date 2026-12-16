
import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  
  import { UsersService } from '../users/users.service';
  import { StatutoryRecordsRepository } from './repositories/statutory-records.repository';
  import { CreateStatutoryRecordDto } from './dto/create-statutory-record.dto';
  import { UpdateStatutoryRecordDto } from './dto/update-statutory-record.dto';
  import { GetStatutoryRecordsQueryDto } from './dto/get-statutory-records-query.dto';
  
  @Injectable()
  export class StatutoryRecordsService {
    constructor(
      private readonly statutoryRecordsRepository: StatutoryRecordsRepository,
      private readonly usersService: UsersService,
    ) {}
  
    private async validateUser(userId: string) {
      const user = await this.usersService.findById(userId);
  
      if (!user) {
        throw new NotFoundException('User not found');
      }
    }
  
    private validateRecordMonth(recordMonth: string) {
      const date = new Date(`${recordMonth}T00:00:00.000Z`);
  
      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== recordMonth ||
        date.getUTCDate() !== 1
      ) {
        throw new BadRequestException(
          'record_month must be a valid first day of the month',
        );
      }
    }
  
    private isUniqueViolation(error: unknown): boolean {
      return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23505'
      );
    }

    private validateDateRange(startDate?: string, endDate?: string) {
      if (
        startDate &&
        endDate &&
        new Date(startDate) > new Date(endDate)
      ) {
        throw new BadRequestException(
          'startDate cannot be after endDate',
        );
      }
    }
  
    async create(userId: string, data: CreateStatutoryRecordDto) {
      await this.validateUser(userId);
      this.validateRecordMonth(data.record_month);
  
      try {
        return await this.statutoryRecordsRepository.create(userId, data);
      } catch (error) {
        if (this.isUniqueViolation(error)) {
          throw new ConflictException(
            `A ${data.type} record already exists for this month`,
          );
        }
  
        throw error;
      }
    }
  
    async findAll(userId: string, filters: GetStatutoryRecordsQueryDto) {
      await this.validateUser(userId);
      this.validateDateRange(filters.startDate, filters.endDate);

      return this.statutoryRecordsRepository.findAll(userId, filters);
    }
  
    async findById(userId: string, id: string) {
      await this.validateUser(userId);
  
      const record = await this.statutoryRecordsRepository.findById(
        userId,
        id,
      );
  
      if (!record) {
        throw new NotFoundException('Statutory record not found');
      }
  
      return record;
    }
  
    async update(
      userId: string,
      id: string,
      data: UpdateStatutoryRecordDto,
    ) {
      await this.validateUser(userId);
  
      if (Object.keys(data).length === 0) {
        throw new BadRequestException(
          'Provide at least one field to update',
        );
      }
  
      if (data.record_month) {
        this.validateRecordMonth(data.record_month);
      }
  
      const existingRecord =
        await this.statutoryRecordsRepository.findById(userId, id);
  
      if (!existingRecord) {
        throw new NotFoundException('Statutory record not found');
      }
  
      try {
        return await this.statutoryRecordsRepository.update(
          userId,
          id,
          data,
        );
      } catch (error) {
        if (this.isUniqueViolation(error)) {
          throw new ConflictException(
            'A record of this type already exists for this month',
          );
        }
  
        throw error;
      }
    }
  
    async delete(userId: string, id: string) {
      await this.validateUser(userId);
  
      const deletedCount =
        await this.statutoryRecordsRepository.delete(userId, id);
  
      if (deletedCount === 0) {
        throw new NotFoundException('Statutory record not found');
      }
    }
  
    async getSummary(
      userId: string,
      filters: GetStatutoryRecordsQueryDto = {},
    ) {
      await this.validateUser(userId);
      this.validateDateRange(filters.startDate, filters.endDate);

      const rows = await this.statutoryRecordsRepository.getSummary(
        userId,
        filters,
      );
  
      const summary = {
        PF: {
          total_amount: '0.00',
          record_count: 0,
        },
        ESI: {
          total_amount: '0.00',
          record_count: 0,
        },
      };
  
      for (const row of rows) {
        const type = row.type as 'PF' | 'ESI';
  
        summary[type] = {
          total_amount: String(row.total_amount ?? '0.00'),
          record_count: Number(row.record_count),
        };
      }
  
      return summary;
    }
  }
  