import { BadRequestException, Injectable } from '@nestjs/common';

import { withImpliedReads } from '../../utils/admin-rules.util';
import { AdminScope } from '@academyos/enums';

@Injectable()
export class ValidateAdminScopesService {
  private readonly valid = new Set<string>(Object.values(AdminScope));

  execute(scopes: string[]): AdminScope[] {
    const invalid = scopes.filter((scope) => !this.valid.has(scope));

    if (invalid.length) {
      throw new BadRequestException(`صلاحيات غير معروفة: ${invalid.join(', ')}`);
    }

    return withImpliedReads([...new Set(scopes)] as AdminScope[]);
  }
}
