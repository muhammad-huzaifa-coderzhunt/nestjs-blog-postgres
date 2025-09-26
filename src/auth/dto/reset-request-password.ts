import { IsNotEmpty, IsString } from 'class-validator';

export class ResetRequestDTO {
  @IsNotEmpty()
  @IsString()
  email: string;
}
