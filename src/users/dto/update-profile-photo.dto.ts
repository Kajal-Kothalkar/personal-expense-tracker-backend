
import {
    IsOptional,
    IsString,
    MaxLength,
  } from 'class-validator';
  
  export class UpdateProfilePhotoDto {
    @IsOptional()
    @IsString()
    @MaxLength(2000)
    profile_photo?: string | null;
  }
  