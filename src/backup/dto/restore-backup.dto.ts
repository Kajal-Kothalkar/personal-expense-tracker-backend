
import {
    Equals,
    IsBoolean,
    IsDefined,
    IsOptional,
    IsString,
    ValidateNested,
    IsDateString,
  } from 'class-validator';
  import { Type } from 'class-transformer';
  
  import { BackupDataDto } from './backup-data.dto';
  
  export class RestoreBackupDto {
    @IsString()
    @Equals('1.0')
    version: string;
  
    @IsOptional()
    @IsDateString()
    exported_at?: string;
  
    @IsDefined()
    @ValidateNested()
    @Type(() => BackupDataDto)
    data: BackupDataDto;
  
    @IsBoolean()
    @Equals(true, {
      message: 'confirm_replace must be true to restore backup',
    })
    confirm_replace: boolean;
  }
  