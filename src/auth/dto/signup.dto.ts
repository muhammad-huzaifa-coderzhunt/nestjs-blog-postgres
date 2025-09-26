import { IsEmail, IsNotEmpty, MinLength, MaxLength } from 'class-validator';

export class SignupDto {
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @MinLength(6)
  @MaxLength(10)
  password: string;
}
