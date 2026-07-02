import { IsString, MinLength } from 'class-validator';

export class LinkByCodeDto {
  @IsString()
  @MinLength(6)
  code: string;
}
