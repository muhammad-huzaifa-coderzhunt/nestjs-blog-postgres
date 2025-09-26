import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateBlogDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsString()
  content: string;

  @IsOptional()
  @IsString()
    image:string;
}

export class UpdateBlogDto extends CreateBlogDto {}
