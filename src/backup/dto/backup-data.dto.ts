
import {
    ArrayMaxSize,
    IsArray,
    IsObject,
  } from 'class-validator';
  
  export class BackupDataDto {
    @IsArray()
    @ArrayMaxSize(50000)
    @IsObject({ each: true })
    accounts: Record<string, unknown>[];
  
    @IsArray()
    @ArrayMaxSize(50000)
    @IsObject({ each: true })
    future_plans: Record<string, unknown>[];
  
    @IsArray()
    @ArrayMaxSize(50000)
    @IsObject({ each: true })
    transactions: Record<string, unknown>[];
  
    @IsArray()
    @ArrayMaxSize(50000)
    @IsObject({ each: true })
    statutory_records: Record<string, unknown>[];
  
    @IsArray()
    @ArrayMaxSize(50000)
    @IsObject({ each: true })
    budgets: Record<string, unknown>[];
  }
  