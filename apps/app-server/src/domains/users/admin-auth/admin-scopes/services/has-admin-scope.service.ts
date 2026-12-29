import { ForbiddenException, Injectable } from '@nestjs/common';
import { ResolveAdminScopesService, ResolvedAdminScopes } from './resolve-admin-scopes.service';
import { AdminScope } from '@academyos/enums';

@Injectable()
export class HasAdminScopeService {
  constructor(private readonly resolveAdminScopesService: ResolveAdminScopesService) {}

  async execute(userId: string, required: AdminScope[]): Promise<ResolvedAdminScopes> {
    const resolved = await this.resolveAdminScopesService.execute(userId);

    if (resolved.isSuperAdmin || !required.length) return resolved;

    const allowed = required.some((scope) => resolved.scopes.includes(scope));
    if (!allowed) {
      throw new ForbiddenException(`ليس لديك الصلاحية المطلوبة: ${required.join(' أو ')}`);
    }

    return resolved;
  }
}
