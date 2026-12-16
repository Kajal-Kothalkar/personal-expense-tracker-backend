import {
    IsDateString,
    IsNumber,
    Matches,
    Max,
    Min,
  } from 'class-validator';
  
  export class CreateBudgetDto {
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0.01)
    @Max(9999999999.99)
    amount: number;
  
    @IsDateString()
    @Matches(/^\d{4}-\d{2}-01$/, {
      message: 'effective_from must be the first day of the month (YYYY-MM-01)',
    })
    effective_from: string;
  }