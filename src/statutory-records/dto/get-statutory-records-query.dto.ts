import { IsDateString, IsEnum, IsOptional, Matches } from 'class-validator';
import { StatutoryRecordType } from './create-statutory-record.dto';

export class GetStatutoryRecordsQueryDto {
  @IsOptional()
  @IsEnum(StatutoryRecordType)
  type?: StatutoryRecordType;

  /** Exact month key stored in DB (first day), e.g. 2024-06-01 */
  @IsOptional()
  @IsDateString()
  @Matches(/^\d{4}-\d{2}-01$/, {
    message: 'record_month must be in YYYY-MM-01 format',
  })
  record_month?: string;

  /** Calendar month filter, e.g. 2024-06 */
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'month must be in YYYY-MM format',
  })
  month?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}