
import {
    IsDateString,
    IsEnum,
    IsNumber,
    IsOptional,
    IsString,
    Matches,
    Max,
    MaxLength,
    Min,
  } from 'class-validator';
  
  import { StatutoryRecordType } from './create-statutory-record.dto';
  
  export class UpdateStatutoryRecordDto {
    @IsOptional()
    @IsEnum(StatutoryRecordType)
    type?: StatutoryRecordType;
  
    @IsOptional()
    @IsString()
    @MaxLength(150)
    name?: string | null;
  
    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0.01)
    @Max(9999999999.99)
    amount?: number;
  
    @IsOptional()
    @IsDateString()
    @Matches(/^\d{4}-\d{2}-01$/, {
      message: 'record_month must be the first day of the month (YYYY-MM-01)',
    })
    record_month?: string;
  }
  