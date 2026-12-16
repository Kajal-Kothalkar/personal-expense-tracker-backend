import { IsNumber, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateFuturePlanDto {
  @IsString()
  @MaxLength(150)
  name: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(9999999999.99)
  target_amount: number;
}