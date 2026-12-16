import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { UsersModule } from '../users/users.module';

import { FuturePlansController } from './future-plans.controller';
import { FuturePlansService } from './future-plans.service';
import { FuturePlansRepository } from './repositories/future-plans.repository';

@Module({
  imports: [DatabaseModule, UsersModule],
  controllers: [FuturePlansController],
  providers: [FuturePlansService, FuturePlansRepository],
  exports: [FuturePlansService],
})
export class FuturePlansModule {}