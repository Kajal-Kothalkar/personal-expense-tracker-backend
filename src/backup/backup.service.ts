
import {
    BadRequestException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  import { isUUID } from 'class-validator';
  
  import { UsersService } from '../users/users.service';
  import { BackupRepository } from './repositories/backup.repository';
  import { RestoreBackupDto } from './dto/restore-backup.dto';
  
  @Injectable()
  export class BackupService {
    constructor(
      private readonly usersService: UsersService,
      private readonly backupRepository: BackupRepository,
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
  
    // Export user's financial data.
    async exportBackup(userId: string) {
      await this.validateUser(userId);
  
      const data =
        await this.backupRepository.exportUserData(userId);
  
      return {
        version: '1.0',
        exported_at: new Date().toISOString(),
        data,
      };
    }
  
    // Validate foreign-key relationships in backup data.
    private validateReferences(data: RestoreBackupDto['data']) {
      const accountIds = new Set(
        data.accounts.map((account) => account.id),
      );
  
      const futurePlanIds = new Set(
        data.future_plans.map((plan) => plan.id),
      );
  
      // Every future plan must reference an account in this backup.
      for (const plan of data.future_plans) {
        if (!accountIds.has(plan.account_id)) {
          throw new BadRequestException(
            'A future plan references an account missing from the backup',
          );
        }
      }
  
      // Transactions must reference accounts and plans in this backup.
      for (const transaction of data.transactions) {
        if (
          transaction.from_account_id != null &&
          !accountIds.has(transaction.from_account_id)
        ) {
          throw new BadRequestException(
            'A transaction references a source account missing from the backup',
          );
        }
  
        if (
          transaction.to_account_id != null &&
          !accountIds.has(transaction.to_account_id)
        ) {
          throw new BadRequestException(
            'A transaction references a destination account missing from the backup',
          );
        }
  
        if (
          transaction.future_plan_id != null &&
          !futurePlanIds.has(transaction.future_plan_id)
        ) {
          throw new BadRequestException(
            'A transaction references a future plan missing from the backup',
          );
        }
      }
    }
  
    // Restore user's financial data.
    async restoreBackup(
      userId: string,
      restoreDto: RestoreBackupDto,
    ) {
      await this.validateUser(userId);
  
      if (restoreDto.confirm_replace !== true) {
        throw new BadRequestException(
          'You must confirm replacement before restoring',
        );
      }
  
      this.validateReferences(restoreDto.data);
  
      const restored =
        await this.backupRepository.restoreUserData(
          userId,
          restoreDto.data,
        );
  
      return {
        message: 'Backup restored successfully',
        restored_at: new Date().toISOString(),
        restored_records: restored,
      };
    }
  }
  