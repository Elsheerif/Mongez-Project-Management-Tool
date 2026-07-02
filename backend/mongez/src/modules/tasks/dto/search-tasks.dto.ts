import { IsOptional, IsString } from 'class-validator';

export class SearchTasksDto {
  @IsOptional()
  @IsString()
  q: string = '';

  @IsString()
  spaceId!: string;

  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;
}
