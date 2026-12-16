
import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { DatabaseModule } from './database/database.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';

import { StatutoryRecordsModule } from './statutory-records/statutory-records.module';
import { BudgetsModule } from './budgets/budgets.module';
import { AccountsModule } from './accounts/accounts.module';
import { FuturePlansModule } from './future-plans/future-plans.module';
import { TransactionsModule } from './transactions/transactions.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { BackupModule } from './backup/backup.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    DatabaseModule,
    UsersModule,
    AuthModule,
    StatutoryRecordsModule,
    BudgetsModule,
    AccountsModule,
    FuturePlansModule,
    TransactionsModule,
    DashboardModule,
    BackupModule,
  ],

  controllers: [AppController],

  providers: [AppService],
})
export class AppModule {}
