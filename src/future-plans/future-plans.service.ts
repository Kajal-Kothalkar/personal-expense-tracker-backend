import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  import { isUUID } from 'class-validator';
  import { DatabaseService } from '../database/database.service';
  import { UsersService } from '../users/users.service';
  import { FuturePlansRepository } from './repositories/future-plans.repository';
  import { CreateFuturePlanDto } from './dto/create-future-plan.dto';
  import { UpdateFuturePlanDto } from './dto/update-future-plan.dto';
  import { FuturePlanAmountDto } from './dto/future-plan-amount.dto';
  
  @Injectable()
  export class FuturePlansService {
    constructor(
      private readonly databaseService: DatabaseService,
      private readonly usersService: UsersService,
      private readonly futurePlansRepository: FuturePlansRepository,
    ) {}
  
    // Convert an amount into integer paise to avoid floating-point comparisons.
    private toPaise(amount: string | number): number {
      return Math.round(Number(amount) * 100);
    }
  
    // Convert paise back into a decimal amount.
    private fromPaise(amount: number): string {
      return (amount / 100).toFixed(2);
    }
  
    // Format a database plan for the API response.
    private formatPlan(plan: any) {
      const targetAmount = Number(plan.target_amount);
      const savedAmount = Number(plan.saved_amount);
  
      return {
        ...plan,
        target_amount: targetAmount,
        saved_amount: savedAmount,
        remaining_amount: Number(
          (targetAmount - savedAmount).toFixed(2),
        ),
      };
    }
  
    // Validate the temporary user ID received through the request header.
    private async validateUser(userId: string) {
      if (!userId || !isUUID(userId)) {
        throw new BadRequestException('Authenticated user ID must be a valid UUID');
      }
  
      const user = await this.usersService.findById(userId);
  
      if (!user) {
        throw new NotFoundException('User not found');
      }
  
      return user;
    }
  
    // Create a future plan.
    async create(userId: string, dto: CreateFuturePlanDto) {
      await this.validateUser(userId);
  
      const salaryAccount =
        await this.futurePlansRepository.findSalaryAccount(userId);
  
      if (!salaryAccount) {
        throw new NotFoundException('Salary Account not found');
      }
  
      const plan = await this.futurePlansRepository.create(
        userId,
        salaryAccount.id,
        {
          name: dto.name.trim(),
          target_amount: dto.target_amount.toFixed(2),
        },
      );
  
      return this.formatPlan(plan);
    }
  
    // Get all plans.
    async findAll(userId: string) {
      await this.validateUser(userId);
  
      const plans = await this.futurePlansRepository.findAll(userId);
  
      return plans.map((plan) => this.formatPlan(plan));
    }
  
    // Get one plan.
    async findOne(userId: string, planId: string) {
      await this.validateUser(userId);
  
      const plan = await this.futurePlansRepository.findById(
        userId,
        planId,
      );
  
      if (!plan) {
        throw new NotFoundException('Future plan not found');
      }
  
      return this.formatPlan(plan);
    }
  
    // Update a plan's name or target amount.
    async update(
      userId: string,
      planId: string,
      dto: UpdateFuturePlanDto,
    ) {
      await this.validateUser(userId);
  
      if (dto.name === undefined && dto.target_amount === undefined) {
        throw new BadRequestException(
          'Provide at least one field to update',
        );
      }
  
      return this.databaseService.knex.transaction(async (trx) => {
        const plan = await this.futurePlansRepository.findByIdForUpdate(
          trx,
          userId,
          planId,
        );
  
        if (!plan) {
          throw new NotFoundException('Future plan not found');
        }
  
        if (plan.is_archived) {
          throw new ConflictException(
            'Archived future plans cannot be updated',
          );
        }
  
        const currentSaved = this.toPaise(plan.saved_amount);
  
        if (
          dto.target_amount !== undefined &&
          this.toPaise(dto.target_amount) < currentSaved
        ) {
          throw new BadRequestException(
            'Target amount cannot be less than the saved amount',
          );
        }
  
        const updateData: {
          name?: string;
          target_amount?: string;
        } = {};
  
        if (dto.name !== undefined) {
          updateData.name = dto.name.trim();
        }
  
        if (dto.target_amount !== undefined) {
          updateData.target_amount = dto.target_amount.toFixed(2);
        }
  
        const updatedPlan = await this.futurePlansRepository.update(
          trx,
          userId,
          planId,
          updateData,
        );
  
        return this.formatPlan(updatedPlan);
      });
    }
  
    // Reserve money for a future plan.
    async reserve(
      userId: string,
      planId: string,
      dto: FuturePlanAmountDto,
    ) {
      await this.validateUser(userId);
  
      const amount = this.toPaise(dto.amount);
  
      return this.databaseService.knex.transaction(async (trx) => {
        // Lock Salary Account first so concurrent reservations are serialized.
        const salaryAccount =
          await this.futurePlansRepository.findSalaryAccountForUpdate(
            trx,
            userId,
          );
  
        if (!salaryAccount) {
          throw new NotFoundException('Salary Account not found');
        }
  
        // Lock the plan before checking and updating its saved amount.
        const plan = await this.futurePlansRepository.findByIdForUpdate(
          trx,
          userId,
          planId,
        );
  
        if (!plan) {
          throw new NotFoundException('Future plan not found');
        }
  
        if (plan.is_archived) {
          throw new ConflictException(
            'Cannot reserve money for an archived plan',
          );
        }
  
        const target = this.toPaise(plan.target_amount);
        const saved = this.toPaise(plan.saved_amount);
        const remaining = target - saved;
  
        if (amount > remaining) {
          throw new BadRequestException(
            'Reservation amount exceeds the plan remaining amount',
          );
        }
  
        const salaryBalance = this.toPaise(salaryAccount.balance);
  
        const reservedAmount =
          await this.futurePlansRepository.getActiveReservedAmount(
            userId,
            trx,
          );
  
        const availableSalary = salaryBalance -
          this.toPaise(reservedAmount);
  
        if (amount > availableSalary) {
          throw new BadRequestException(
            'Insufficient available balance in Salary Account',
          );
        }
  
        const newSavedAmount = saved + amount;
  
        const updatedPlan =
          await this.futurePlansRepository.updateSavedAmount(
            trx,
            userId,
            planId,
            this.fromPaise(newSavedAmount),
          );
  
        // Record the reservation in the transactions table.
        await this.futurePlansRepository.createTransaction(trx, {
          user_id: userId,
          name: `Reserve for ${plan.name}`,
          type: 'Future Plan Reserve',
          future_plan_id: planId,
          amount: this.fromPaise(amount),
          description: dto.description ?? null,
        });
  
        return {
          plan: this.formatPlan(updatedPlan),
          available_salary_balance: Number(
            this.fromPaise(availableSalary - amount),
          ),
        };
      });
    }
  
    // Release money from a future plan.
    async release(
      userId: string,
      planId: string,
      dto: FuturePlanAmountDto,
    ) {
      await this.validateUser(userId);
  
      const amount = this.toPaise(dto.amount);
  
      return this.databaseService.knex.transaction(async (trx) => {
        const plan = await this.futurePlansRepository.findByIdForUpdate(
          trx,
          userId,
          planId,
        );
  
        if (!plan) {
          throw new NotFoundException('Future plan not found');
        }
  
        if (plan.is_archived) {
          throw new ConflictException(
            'Cannot release money from an archived plan',
          );
        }
  
        const saved = this.toPaise(plan.saved_amount);
  
        if (amount > saved) {
          throw new BadRequestException(
            'Release amount exceeds the saved amount',
          );
        }
  
        const newSavedAmount = saved - amount;
  
        const updatedPlan =
          await this.futurePlansRepository.updateSavedAmount(
            trx,
            userId,
            planId,
            this.fromPaise(newSavedAmount),
          );
  
        await this.futurePlansRepository.createTransaction(trx, {
          user_id: userId,
          name: `Release from ${plan.name}`,
          type: 'Future Plan Release',
          future_plan_id: planId,
          amount: this.fromPaise(amount),
          description: dto.description ?? null,
        });
  
        return this.formatPlan(updatedPlan);
      });
    }
  
    // Archive a plan without releasing reserved money.
    async archiveOnly(userId: string, planId: string) {
      await this.validateUser(userId);

      return this.databaseService.knex.transaction(async (trx) => {
        const plan = await this.futurePlansRepository.findByIdForUpdate(
          trx,
          userId,
          planId,
        );

        if (!plan) {
          throw new NotFoundException('Future plan not found');
        }

        if (plan.is_archived) {
          throw new ConflictException('Future plan is already archived');
        }

        const archivedPlan = await this.futurePlansRepository.archive(
          trx,
          userId,
          planId,
        );

        return this.formatPlan(archivedPlan);
      });
    }

    // Archive a plan and release its remaining reserved amount.
    async remove(userId: string, planId: string) {
      await this.validateUser(userId);
  
      return this.databaseService.knex.transaction(async (trx) => {
        const plan = await this.futurePlansRepository.findByIdForUpdate(
          trx,
          userId,
          planId,
        );
  
        if (!plan) {
          throw new NotFoundException('Future plan not found');
        }
  
        if (plan.is_archived) {
          throw new ConflictException('Future plan is already archived');
        }
  
        const saved = this.toPaise(plan.saved_amount);
  
        // Record the release before archiving if the plan has reserved money.
        if (saved > 0) {
          await this.futurePlansRepository.createTransaction(trx, {
            user_id: userId,
            name: `Release from archived plan: ${plan.name}`,
            type: 'Future Plan Release',
            future_plan_id: planId,
            amount: this.fromPaise(saved),
            description: 'Reserved amount released because the plan was archived',
          });
        }
  
        // Keep saved_amount unchanged for historical information.
        // Archived plans are excluded from the active reserved total.
        const archivedPlan = await this.futurePlansRepository.archive(
          trx,
          userId,
          planId,
        );
  
        return this.formatPlan(archivedPlan);
      });
    }
  
    // Get the reserve/release history of a plan.
    async findTransactions(userId: string, planId: string) {
      await this.validateUser(userId);
  
      const plan = await this.futurePlansRepository.findById(
        userId,
        planId,
      );
  
      if (!plan) {
        throw new NotFoundException('Future plan not found');
      }
  
      return this.futurePlansRepository.findTransactions(
        userId,
        planId,
      );
    }
  }