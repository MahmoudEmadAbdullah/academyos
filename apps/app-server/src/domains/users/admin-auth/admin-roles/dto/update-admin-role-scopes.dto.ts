import { IsArray, IsEnum } from 'class-validator';
import { AdminScope } from '@academyos/enums';

export class UpdateAdminRoleScopesDto {
  @IsArray() @IsEnum(AdminScope, { each: true })
  scopes: AdminScope[];
}
