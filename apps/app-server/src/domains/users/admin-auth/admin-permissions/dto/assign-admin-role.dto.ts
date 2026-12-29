import { IsMongoId } from 'class-validator';

export class AssignAdminRoleDto {
  @IsMongoId()
  user: string;

  @IsMongoId()
  role: string;
}
