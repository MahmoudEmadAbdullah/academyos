import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { HasAdminScopeService } from 'src/domains/users/admin-auth/admin-scopes/services';
import { GatewayContext } from '../context/gateway-context';
import { REQUIRED_SCOPES_KEY } from '../decorators/require-scope.decorator';
import { AdminScope, ClientType } from '@academyos/enums';

@Injectable()
export class AdminScopeGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly hasAdminScopeService: HasAdminScopeService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required =
      this.reflector.getAllAndOverride<AdminScope[]>(REQUIRED_SCOPES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    const ctx = GqlExecutionContext.create(context).getContext<GatewayContext>();
    if (!ctx.user) throw new ForbiddenException('لا تملك صلاحيات كافية');

    if (ctx.user.client !== ClientType.ADMIN_WEB) {
      throw new ForbiddenException({ code: 'ADMIN_SESSION_REQUIRED', message: 'يُرجى تسجيل الدخول من لوحة الإدارة.' });
    }

    ctx.admin = await this.hasAdminScopeService.execute(ctx.user._id, required);
    return true;
  }
}
