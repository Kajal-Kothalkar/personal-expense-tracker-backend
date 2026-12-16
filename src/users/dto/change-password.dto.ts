
import {
    IsString,
    MinLength,
    MaxLength,
    Matches,
  } from 'class-validator';
  
  export class ChangePasswordDto {
    @IsString()
    @MinLength(8)
    @MaxLength(72)
    current_password: string;
  
    @IsString()
    @MinLength(8)
    @MaxLength(72)
    @Matches(/\S/, {
      message: 'New password cannot contain only whitespace',
    })
    new_password: string;
  }
  