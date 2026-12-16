import { IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class FuturePlanAmountDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(9999999999.99)
  amount: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}