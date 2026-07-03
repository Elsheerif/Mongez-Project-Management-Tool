import { IsEmail, IsOptional, IsString } from 'class-validator';

export class InviteMemberDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  role?: string = 'MEMBER';

  @IsOptional()
  @IsString()
  departmentId?: string;
}

export class UpdateMemberRoleDto {
  @IsString()
  role: string;

  @IsOptional()
  @IsString()
  departmentId?: string;
}
