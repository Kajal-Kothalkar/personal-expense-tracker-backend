
import {
    IsOptional,
    IsString,
    MaxLength,
  } from 'class-validator';
  
  export class UpdateUserDto {
    @IsOptional()
    @IsString()
    @MaxLength(150)
    name?: string;
  
    @IsOptional()
    @IsString()
    @MaxLength(20)
    phone?: string | null;
  
    @IsOptional()
    @IsString()
    @MaxLength(2000)
    address?: string | null;
  }
  