import { IsOptional, IsString } from 'class-validator';

export class ListSpaceTasksDto {
  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;
}
