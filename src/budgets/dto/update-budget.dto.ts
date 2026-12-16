import {
    IsNumber,
    IsOptional,
    Max,
    Min,
  } from 'class-validator';
  
  export class UpdateBudgetDto {
    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0.01)
    @Max(9999999999.99)
    amount?: number;
  }