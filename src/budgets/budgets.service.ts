import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  
  import { isUUID } from 'class-validator';
  
  import { UsersService } from '../users/users.service';
  
  import { BudgetsRepository } from './repositories/budgets.repository';
  
  import { CreateBudgetDto } from './dto/create-budget.dto';
  import { UpdateBudgetDto } from './dto/update-budget.dto';
  import { GetBudgetsQueryDto } from './dto/get-budgets-query.dto';
  
  @Injectable()
  export class BudgetsService {
    constructor(
      private readonly budgetsRepository: BudgetsRepository,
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
  
    // Get the first day of the current month
    private getCurrentMonth(): string {
      const date = new Date();
  
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
  
      return `${year}-${month}-01`;
    }
  
    // Validate the first day of a month
    private validateMonth(month: string) {
      const date = new Date(`${month}T00:00:00.000Z`);
  
      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== month ||
        date.getUTCDate() !== 1
      ) {
        throw new BadRequestException(
          'Date must be a valid first day of the month',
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
  
    // Create a budget
    async create(userId: string, data: CreateBudgetDto) {
      await this.validateUser(userId);
  
      this.validateMonth(data.effective_from);
  
      const existingBudget =
        await this.budgetsRepository.findApplicableBudget(
          userId,
          data.effective_from,
        );
  
      if (existingBudget) {
        const existingDate = String(existingBudget.effective_from).slice(0, 10);
  
        // A budget already exists for this exact month
        if (existingDate === data.effective_from) {
          throw new ConflictException(
            'A budget already exists for this month. Use PATCH to update it.',
          );
        }
  
        // Same amount: reuse the previous budget
        if (Number(existingBudget.amount) === data.amount) {
          return {
            ...existingBudget,
            carried_forward: true,
          };
        }
      }
  
      // Different amount: create a new budget record
      try {
        return await this.budgetsRepository.create(userId, data);
      } catch (error) {
        if (this.isUniqueViolation(error)) {
          throw new ConflictException(
            'A budget already exists for this month',
          );
        }
  
        throw error;
      }
    }
  
    // Get current month's applicable budget
    async getCurrent(userId: string) {
      await this.validateUser(userId);
  
      const month = this.getCurrentMonth();
  
      const budget =
        await this.budgetsRepository.findApplicableBudget(userId, month);
  
      if (!budget) {
        throw new NotFoundException(
          'No budget has been configured for the current month',
        );
      }
  
      return {
        ...budget,
        month,
      };
    }
  
    // Get budget history
    async findAll(userId: string) {
      await this.validateUser(userId);
  
      return this.budgetsRepository.findAll(userId);
    }
  
    // Get a particular budget by ID
    async findById(userId: string, id: string) {
      await this.validateUser(userId);
  
      const budget = await this.budgetsRepository.findById(userId, id);
  
      if (!budget) {
        throw new NotFoundException('Budget not found');
      }
  
      return budget;
    }
  
    // Update a budget
    async update(
      userId: string,
      id: string,
      data: UpdateBudgetDto,
    ) {
      await this.validateUser(userId);
  
      if (Object.keys(data).length === 0) {
        throw new BadRequestException(
          'Provide at least one field to update',
        );
      }
  
      const existingBudget =
        await this.budgetsRepository.findById(userId, id);
  
      if (!existingBudget) {
        throw new NotFoundException('Budget not found');
      }
  
      return this.budgetsRepository.update(userId, id, data);
    }
  
    // Delete a budget
    async delete(userId: string, id: string) {
      await this.validateUser(userId);
  
      const deletedCount =
        await this.budgetsRepository.delete(userId, id);
  
      if (deletedCount === 0) {
        throw new NotFoundException('Budget not found');
      }
    }
  
    // Get monthly budget summary
    async getSummary(
      userId: string,
      filters: GetBudgetsQueryDto,
    ) {
      await this.validateUser(userId);
  
      const month = filters.month ?? this.getCurrentMonth();
  
      this.validateMonth(month);
  
      const budget =
        await this.budgetsRepository.findApplicableBudget(userId, month);
  
      const totalSpent =
        await this.budgetsRepository.getMonthlyExpenses(userId, month);
  
      const budgetAmount = Number(budget?.amount ?? 0);
      const spentAmount = Number(totalSpent);
  
      return {
        month,
        budget_amount: budget ? String(budget.amount) : null,
        total_spent: totalSpent,
        remaining_amount: budget
          ? (budgetAmount - spentAmount).toFixed(2)
          : null,
      };
    }
  }