
import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { UsersModule } from '../users/users.module';

import { BackupController } from './backup.controller';
import { BackupService } from './backup.service';
import { BackupRepository } from './repositories/backup.repository';

@Module({
  imports: [
    DatabaseModule,
    UsersModule,
  ],
  controllers: [BackupController],
  providers: [
    BackupService,
    BackupRepository,
  ],
})
export class BackupModule {}
