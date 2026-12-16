import {
    IsNumber,
    Max,
    Min,
  } from 'class-validator';
  
  export class InitializeAccountsDto {
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    @Max(9999999999.99)
    salary_account_balance: number;
  
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    @Max(9999999999.99)
    savings_account_balance: number;
  
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    @Max(9999999999.99)
    cash_wallet_balance: number;
  }