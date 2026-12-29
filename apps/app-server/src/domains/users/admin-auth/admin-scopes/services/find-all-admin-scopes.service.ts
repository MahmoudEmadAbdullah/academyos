import { Injectable } from '@nestjs/common';
import { ADMIN_SCOPE_GROUPS, AdminScopeGroup } from 'src/shared/constants';
import { AdminScope } from '@academyos/enums';

@Injectable()
export class FindAllAdminScopesService {
  execute(): AdminScopeGroup[] {
    return ADMIN_SCOPE_GROUPS;
  }

  flat(): AdminScope[] {
    return Object.values(AdminScope);
  }
}
