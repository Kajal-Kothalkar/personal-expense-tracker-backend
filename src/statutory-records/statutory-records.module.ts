
import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { UsersModule } from '../users/users.module';

import { StatutoryRecordsController } from './statutory-records.controller';
import { StatutoryRecordsService } from './statutory-records.service';
import { StatutoryRecordsRepository } from './repositories/statutory-records.repository';

@Module({
  imports: [DatabaseModule, UsersModule],
  controllers: [StatutoryRecordsController],
  providers: [
    StatutoryRecordsService,
    StatutoryRecordsRepository,
  ],
})
export class StatutoryRecordsModule {}
