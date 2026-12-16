import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  
  import { isUUID } from 'class-validator';
  
  import { UsersService } from '../users/users.service';
  
  import { AccountsRepository } from './repositories/accounts.repository';
  
  import { InitializeAccountsDto } from './dto/initialize-accounts.dto';
  
  @Injectable()
  export class AccountsService {
    constructor(
      private readonly accountsRepository: AccountsRepository,
      private readonly usersService: UsersService,
    ) {}
  
    // Validate the temporary user ID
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
    }
  
    // Convert monetary values to integer paise/cents
    private toMinorUnits(amount: string | number): number {
      return Math.round(Number(amount) * 100);
    }
  
    // Format integer minor units as a decimal amount
    private formatAmount(amount: number): string {
      return (amount / 100).toFixed(2);
    }
  
    // Initialize all three accounts
    async initialize(
      userId: string,
      data: InitializeAccountsDto,
    ) {
      await this.validateUser(userId);
  
      const existingAccounts =
        await this.accountsRepository.findAll(userId);
  
      if (existingAccounts.length > 0) {
        throw new ConflictException(
          'Accounts have already been initialized',
        );
      }
  
      try {
        return await this.accountsRepository.initialize(
          userId,
          data,
        );
      } catch (error) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === '23505'
        ) {
          throw new ConflictException(
            'Accounts have already been initialized',
          );
        }
  
        throw error;
      }
    }
  
    // Get all accounts with available balances
    async findAll(userId: string) {
      await this.validateUser(userId);
  
      const accounts =
        await this.accountsRepository.findAll(userId);
  
      const salaryAccount = accounts.find(
        (account) => account.type === 'Salary Account',
      );
  
      let reservedAmount = '0.00';
  
      if (salaryAccount) {
        reservedAmount =
          await this.accountsRepository.getReservedAmount(
            salaryAccount.id,
          );
      }
  
      return accounts.map((account) => {
        const balance = String(account.balance);
  
        let availableBalance = balance;
  
        if (account.type === 'Salary Account') {
          const balanceInMinorUnits = this.toMinorUnits(balance);
          const reservedInMinorUnits =
            this.toMinorUnits(reservedAmount);
  
          availableBalance = this.formatAmount(
            balanceInMinorUnits - reservedInMinorUnits,
          );
        }
  
        return {
          ...account,
          balance,
          available_balance: availableBalance,
        };
      });
    }
  
    // Get one account by ID
    async findById(userId: string, id: string) {
      await this.validateUser(userId);
  
      const account =
        await this.accountsRepository.findById(userId, id);
  
      if (!account) {
        throw new NotFoundException('Account not found');
      }
  
      const balance = String(account.balance);
  
      let reservedAmount = '0.00';
  
      if (account.type === 'Salary Account') {
        reservedAmount =
          await this.accountsRepository.getReservedAmount(id);
      }
  
      const availableBalance = this.formatAmount(
        this.toMinorUnits(balance) -
        this.toMinorUnits(reservedAmount),
      );
  
      return {
        ...account,
        balance,
        available_balance: availableBalance,
      };
    }
  
    // Get account transaction history
    async findTransactions(
      userId: string,
      accountId: string,
    ) {
      await this.validateUser(userId);
  
      const account =
        await this.accountsRepository.findById(
          userId,
          accountId,
        );
  
      if (!account) {
        throw new NotFoundException('Account not found');
      }
  
      return this.accountsRepository.findTransactions(
        userId,
        accountId,
      );
    }
  }