import { BadRequestException, CanActivate, ExecutionContext, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { EntitlementKey } from 'src/shared/constants';
import {
  CheckEntitlementService,
  ResolvePlatformBillingService,
} from 'src/domains/billing/entitlements/services';
import { HasPlatformActionService } from 'src/domains/platforms/platform-permissions/services';
import { FindPlatformBySubdomainService } from 'src/domains/platforms/platforms/services';
import {
  GatewayContext,
  PLATFORM_HEADER,
  PLATFORM_THEME_HEADER,
} from '../context/gateway-context';
import { requestMemo } from '../context/request-memo';
import { REQUIRED_PLATFORM_ACTIONS_KEY } from '../decorators/require-platform-action.decorator';
import {
  BILLING_EXEMPT_KEY,
  CONSUMED_LIMIT_KEY,
  REQUIRED_FEATURE_KEY,
} from '../decorators/require-entitlement.decorator';
import { COURSE_SCOPED_KEY } from '../decorators/course-scoped.decorator';
import { setRequestStaffScope } from 'src/shared/utils/staff-scope.util';
import { PlatformAction } from '@academyos/enums';

@Injectable()
export class PlatformAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly findPlatformBySubdomainService: FindPlatformBySubdomainService,
    private readonly hasPlatformActionService: HasPlatformActionService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
    private readonly checkEntitlementService: CheckEntitlementService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required =
      this.reflector.getAllAndOverride<PlatformAction[]>(REQUIRED_PLATFORM_ACTIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    const gql = GqlExecutionContext.create(context);
    const ctx = gql.getContext<GatewayContext>();
    if (!ctx.user) throw new ForbiddenException('لا تملك صلاحيات كافية');

    const raw = ctx.req.headers[PLATFORM_HEADER];
    const subdomain = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
    if (!subdomain) throw new BadRequestException(`هيدر ${PLATFORM_HEADER} مطلوب (subdomain المنصة)`);

    const platform = await requestMemo(ctx.req, `platform:${subdomain}`, () => this.findPlatformBySubdomainService.execute(subdomain));
    if (!platform) throw new NotFoundException('المنصة غير موجودة');

    if (ctx.user.impersonatedPlatform && ctx.user.impersonatedPlatform !== String(platform._id)) {
      throw new ForbiddenException({ code: 'IMPERSONATION_SCOPE', message: 'جلسة الدعم مقتصرة على المنصّة التي فُتحت لها.' });
    }

    ctx.platform = platform;
    const access = await requestMemo(ctx.req, `access:${ctx.user._id}:${String(platform._id)}`, () =>
      this.hasPlatformActionService.resolve(ctx.user!._id, String(platform._id)),
    );
    ctx.platformAccess = this.hasPlatformActionService.check(access, required);

    setRequestStaffScope(access.scope, String(ctx.user._id));
    if (access.scope && !this.reflector.getAllAndOverride(COURSE_SCOPED_KEY, [context.getHandler(), context.getClass()])) {
      throw new ForbiddenException({ code: 'STAFF_SCOPE', message: 'هذه الصفحة متاحة لإدارة المنصّة فقط.' });
    }

    const themeRaw = ctx.req.headers[PLATFORM_THEME_HEADER];
    ctx.platformThemeId =
      (Array.isArray(themeRaw) ? themeRaw[0] : themeRaw)?.trim() || null;

    await this.checkBilling(context, gql.getInfo()?.operation?.operation === 'mutation', platform, ctx.req);

    return true;
  }

  private async checkBilling(
    context: ExecutionContext,
    isMutation: boolean,
    platform: { _id: unknown; createdAt?: Date },
    req: GatewayContext['req'],
  ): Promise<void> {
    const targets = [context.getHandler(), context.getClass()];
    const feature = this.reflector.getAllAndOverride<EntitlementKey | undefined>(REQUIRED_FEATURE_KEY, targets);
    const limit = this.reflector.getAllAndOverride<EntitlementKey | undefined>(CONSUMED_LIMIT_KEY, targets);
    const exempt = this.reflector.getAllAndOverride<boolean | undefined>(BILLING_EXEMPT_KEY, targets) === true;

    const needsActive = isMutation && !exempt;
    if (!needsActive && !feature && !limit) return;

    const platformId = String(platform._id);
    const billing = await requestMemo(req, `billing:${platformId}`, () =>
      this.resolvePlatformBillingService.execute({ _id: platformId, createdAt: platform.createdAt }),
    );

    if (needsActive) this.checkEntitlementService.assertActive(billing);
    if (feature) this.checkEntitlementService.assertFeature(billing, feature);
    if (limit) await this.checkEntitlementService.assertLimit(platformId, billing, limit);
  }
}
