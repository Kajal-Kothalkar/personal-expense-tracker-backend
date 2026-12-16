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
  
  export class UpdateTransactionDto {
    @IsOptional()
    @IsString()
    @MaxLength(150)
    name?: string;
  
    @IsOptional()
    @IsIn(['Salary', 'Other Income', 'Expense', 'Account Transfer'])
    type?: string;
  
    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0.01)
    @Max(9999999999.99)
    amount?: number;
  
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
  
    @IsOptional()
    @IsDateString()
    transaction_date?: string;
  }