import {
    IsDateString,
    IsIn,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
    Max,
    MaxLength,
    Min,
  } from 'class-validator';
  
  export class CreateTransactionDto {
    @IsString()
    @MaxLength(150)
    name: string;
  
    @IsIn(['Salary', 'Other Income', 'Expense', 'Account Transfer'])
    type: string;
  
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0.01)
    @Max(9999999999.99)
    amount: number;
  
    @IsOptional()
    @IsUUID()
    from_account_id?: string;
  
    @IsOptional()
    @IsUUID()
    to_account_id?: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(500)
    description?: string;
  
    @IsDateString()
    transaction_date: string;
  }