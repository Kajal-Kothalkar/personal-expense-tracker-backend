import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  import { isUUID } from 'class-validator';
  
  import { DatabaseService } from '../database/database.service';
  import { UsersService } from '../users/users.service';
  
  import { TransactionsRepository } from './repositories/transactions.repository';
  import { CreateTransactionDto } from './dto/create-transaction.dto';
  import { UpdateTransactionDto } from './dto/update-transaction.dto';
  import { GetTransactionsQueryDto } from './dto/get-transactions-query.dto';
  
  type TransactionData = {
    name: string;
    type: string;
    amount: number;
    from_account_id: string | null;
    to_account_id: string | null;
    description: string | null;
    transaction_date: string;
  };
  
  @Injectable()
  export class TransactionsService {
    constructor(
      private readonly databaseService: DatabaseService,
      private readonly usersService: UsersService,
      private readonly transactionsRepository: TransactionsRepository,
    ) {}
  
    // Convert rupees to integer paise to avoid floating-point comparisons.
    private toPaise(amount: string | number): number {
      return Math.round(Number(amount) * 100);
    }
  
    // Convert integer paise to a decimal amount.
    private fromPaise(amount: number): string {
      return (amount / 100).toFixed(2);
    }
  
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
  
    // Validate a date range.
    private validateDateRange(
      startDate?: string,
      endDate?: string,
    ) {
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
  
    // Find an account in the already locked account list.
    private getAccount(accounts: any[], accountId: string | null) {
      if (!accountId) {
        return null;
      }
  
      return accounts.find((account) => account.id === accountId) ?? null;
    }
  
    // Validate transaction fields and account ownership/type.
    private validateTransaction(
      data: TransactionData,
      accounts: any[],
    ) {
      if (!data.name.trim()) {
        throw new BadRequestException('Transaction name cannot be empty');
      }
  
      const amount = this.toPaise(data.amount);
  
      if (amount <= 0) {
        throw new BadRequestException('Amount must be greater than zero');
      }
  
      const fromAccount = this.getAccount(
        accounts,
        data.from_account_id,
      );
  
      const toAccount = this.getAccount(
        accounts,
        data.to_account_id,
      );
  
      if (data.from_account_id && !fromAccount) {
        throw new NotFoundException('Source account not found');
      }
  
      if (data.to_account_id && !toAccount) {
        throw new NotFoundException('Destination account not found');
      }
  
      switch (data.type) {
        case 'Salary':
          if (data.from_account_id || !toAccount) {
            throw new BadRequestException(
              'Salary must have only a destination Salary Account',
            );
          }
  
          if (toAccount.type !== 'Salary Account') {
            throw new BadRequestException(
              'Salary can only be credited to Salary Account',
            );
          }
          break;
  
        case 'Other Income':
          if (data.from_account_id || !toAccount) {
            throw new BadRequestException(
              'Other Income must have only a destination account',
            );
          }
          break;
  
        case 'Expense':
          if (!fromAccount || data.to_account_id) {
            throw new BadRequestException(
              'Expense must have only a source account',
            );
          }
  
          if (
            !['Savings Account', 'Cash Wallet'].includes(
              fromAccount.type,
            )
          ) {
            throw new BadRequestException(
              'Expenses can only be made from Savings Account or Cash Wallet',
            );
          }
          break;
  
        case 'Account Transfer':
          if (!fromAccount || !toAccount) {
            throw new BadRequestException(
              'Account Transfer requires source and destination accounts',
            );
          }
  
          if (fromAccount.id === toAccount.id) {
            throw new BadRequestException(
              'Source and destination accounts must be different',
            );
          }
  
          const validTransfer =
            (fromAccount.type === 'Salary Account' &&
              toAccount.type === 'Savings Account') ||
            (fromAccount.type === 'Savings Account' &&
              toAccount.type === 'Cash Wallet');
  
          if (!validTransfer) {
            throw new BadRequestException(
              'Allowed transfers are Salary Account to Savings Account and Savings Account to Cash Wallet',
            );
          }
          break;
  
        default:
          throw new BadRequestException('Invalid transaction type');
      }
  
      return {
        fromAccount,
        toAccount,
        amount,
      };
    }
  
    // Apply or reverse the balance effect of a transaction.
    private applyBalanceEffect(
      data: TransactionData,
      accounts: any[],
      direction: 1 | -1,
      balances: Map<string, number>,
    ) {
      const { fromAccount, toAccount, amount } =
        this.validateTransaction(data, accounts);
  
      if (data.type === 'Salary' || data.type === 'Other Income') {
        const current = balances.get(toAccount.id)!;
        balances.set(toAccount.id, current + direction * amount);
      }
  
      if (data.type === 'Expense') {
        const current = balances.get(fromAccount.id)!;
        balances.set(fromAccount.id, current - direction * amount);
      }
  
      if (data.type === 'Account Transfer') {
        const sourceBalance = balances.get(fromAccount.id)!;
        const destinationBalance = balances.get(toAccount.id)!;
  
        balances.set(
          fromAccount.id,
          sourceBalance - direction * amount,
        );
  
        balances.set(
          toAccount.id,
          destinationBalance + direction * amount,
        );
      }
    }
  
    // Ensure no account balance becomes negative.
    private validateBalances(balances: Map<string, number>) {
      for (const balance of balances.values()) {
        if (balance < 0) {
          throw new BadRequestException(
            'Insufficient account balance',
          );
        }
      }
    }
  
    // Save all calculated balances to the database.
    private async saveBalances(
      trx: any,
      balances: Map<string, number>,
    ) {
      for (const [accountId, balance] of balances.entries()) {
        await trx('accounts')
          .where({ id: accountId })
          .update({
            balance: this.fromPaise(balance),
          });
      }
    }
  
    // Build the initial balance map from locked account records.
    private createBalanceMap(accounts: any[]) {
      return new Map<string, number>(
        accounts.map((account) => [
          account.id,
          this.toPaise(account.balance),
        ]),
      );
    }
  
    // Create a transaction.
    async create(userId: string, dto: CreateTransactionDto) {
      await this.validateUser(userId);
  
      const data: TransactionData = {
        name: dto.name.trim(),
        type: dto.type,
        amount: dto.amount,
        from_account_id: dto.from_account_id ?? null,
        to_account_id: dto.to_account_id ?? null,
        description: dto.description ?? null,
        transaction_date: dto.transaction_date,
      };
  
      return this.databaseService.knex.transaction(async (trx) => {
        const accounts =
          await this.transactionsRepository.findAccountsForUpdate(
            trx,
            userId,
          );
  
        const balances = this.createBalanceMap(accounts);
  
        this.applyBalanceEffect(data, accounts, 1, balances);
        this.validateBalances(balances);
  
        const transaction = await this.transactionsRepository.create(
          trx,
          {
            user_id: userId,
            ...data,
            amount: this.fromPaise(this.toPaise(data.amount)),
          },
        );
  
        await this.saveBalances(trx, balances);
  
        return transaction;
      });
    }
  
    // Get all transactions with filters.
    async findAll(
      userId: string,
      query: GetTransactionsQueryDto,
    ) {
      await this.validateUser(userId);
  
      this.validateDateRange(query.startDate, query.endDate);
  
      return this.transactionsRepository.findAll(userId, {
        type: query.type,
        accountId: query.accountId,
        startDate: query.startDate,
        endDate: query.endDate,
        month: query.month,
        search: query.search,
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      });
    }
  
    // Get one transaction.
    async findOne(userId: string, transactionId: string) {
      await this.validateUser(userId);
  
      const transaction = await this.transactionsRepository.findById(
        userId,
        transactionId,
      );
  
      if (!transaction) {
        throw new NotFoundException('Transaction not found');
      }
  
      return transaction;
    }
  
    // Update a transaction.
    async update(
      userId: string,
      transactionId: string,
      dto: UpdateTransactionDto,
    ) {
      await this.validateUser(userId);
  
      if (Object.keys(dto).length === 0) {
        throw new BadRequestException(
          'Provide at least one field to update',
        );
      }
  
      return this.databaseService.knex.transaction(async (trx) => {
        const existing =
          await this.transactionsRepository.findByIdForUpdate(
            trx,
            userId,
            transactionId,
          );
  
        if (!existing) {
          throw new NotFoundException('Transaction not found');
        }
  
        if (
          !['Salary', 'Other Income', 'Expense', 'Account Transfer'].includes(
            existing.type,
          )
        ) {
          throw new ConflictException(
            'Future Plan Reserve and Release transactions cannot be updated here',
          );
        }
  
        const accounts =
          await this.transactionsRepository.findAccountsForUpdate(
            trx,
            userId,
          );
  
        const balances = this.createBalanceMap(accounts);
  
        const oldData: TransactionData = {
          name: existing.name,
          type: existing.type,
          amount: Number(existing.amount),
          from_account_id: existing.from_account_id,
          to_account_id: existing.to_account_id,
          description: existing.description,
          transaction_date: existing.transaction_date,
        };
  
        // Reverse the old transaction's balance effect.
        this.applyBalanceEffect(oldData, accounts, -1, balances);
  
        const newData: TransactionData = {
          name: dto.name?.trim() ?? existing.name,
          type: dto.type ?? existing.type,
          amount: dto.amount ?? Number(existing.amount),
          from_account_id:
            dto.from_account_id !== undefined
              ? dto.from_account_id
              : existing.from_account_id,
          to_account_id:
            dto.to_account_id !== undefined
              ? dto.to_account_id
              : existing.to_account_id,
          description:
            dto.description !== undefined
              ? dto.description
              : existing.description,
          transaction_date:
            dto.transaction_date ?? existing.transaction_date,
        };
  
        if (!newData.name) {
          throw new BadRequestException(
            'Transaction name cannot be empty',
          );
        }
  
        // Apply the updated transaction's balance effect.
        this.applyBalanceEffect(newData, accounts, 1, balances);
        this.validateBalances(balances);
  
        const updated = await this.transactionsRepository.update(
          trx,
          userId,
          transactionId,
          {
            ...newData,
            amount: this.fromPaise(this.toPaise(newData.amount)),
          },
        );
  
        await this.saveBalances(trx, balances);
  
        return updated;
      });
    }
  
    // Delete a transaction and reverse its balance effect.
    async remove(userId: string, transactionId: string) {
      await this.validateUser(userId);
  
      return this.databaseService.knex.transaction(async (trx) => {
        const existing =
          await this.transactionsRepository.findByIdForUpdate(
            trx,
            userId,
            transactionId,
          );
  
        if (!existing) {
          throw new NotFoundException('Transaction not found');
        }
  
        if (
          !['Salary', 'Other Income', 'Expense', 'Account Transfer'].includes(
            existing.type,
          )
        ) {
          throw new ConflictException(
            'Future Plan Reserve and Release transactions cannot be deleted here',
          );
        }
  
        const accounts =
          await this.transactionsRepository.findAccountsForUpdate(
            trx,
            userId,
          );
  
        const balances = this.createBalanceMap(accounts);
  
        const oldData: TransactionData = {
          name: existing.name,
          type: existing.type,
          amount: Number(existing.amount),
          from_account_id: existing.from_account_id,
          to_account_id: existing.to_account_id,
          description: existing.description,
          transaction_date: existing.transaction_date,
        };
  
        // Reverse the transaction's old balance effect.
        this.applyBalanceEffect(oldData, accounts, -1, balances);
        this.validateBalances(balances);
  
        await this.transactionsRepository.delete(
          trx,
          userId,
          transactionId,
        );
  
        await this.saveBalances(trx, balances);
  
        return {
          message: 'Transaction deleted successfully',
        };
      });
    }
  }