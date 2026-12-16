import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { UsersModule } from '../users/users.module';

import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { AccountsRepository } from './repositories/accounts.repository';

@Module({
  imports: [DatabaseModule, UsersModule],
  controllers: [AccountsController],
  providers: [
    AccountsService,
    AccountsRepository,
  ],
})
export class AccountsModule {}