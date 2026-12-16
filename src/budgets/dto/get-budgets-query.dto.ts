import {
    IsDateString,
    IsOptional,
    Matches,
  } from 'class-validator';
  
  export class GetBudgetsQueryDto {
    @IsOptional()
    @IsDateString()
    @Matches(/^\d{4}-\d{2}-01$/, {
      message: 'month must be in YYYY-MM-01 format',
    })
    month?: string;
  }