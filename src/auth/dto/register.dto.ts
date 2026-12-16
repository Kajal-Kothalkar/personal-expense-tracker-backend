import {
    IsEmail,
    IsString,
    MaxLength,
    MinLength,
    Matches,
  } from 'class-validator';
  
  export class RegisterDto {
    @IsString()
    @MaxLength(150)
    name: string;
  
    @IsEmail()
    @MaxLength(255)
    email: string;
  
    @IsString()
    @MinLength(8)
    @MaxLength(72)
    @Matches(/\S/, {
      message: 'Password cannot contain only whitespace',
    })
    password: string;
  }