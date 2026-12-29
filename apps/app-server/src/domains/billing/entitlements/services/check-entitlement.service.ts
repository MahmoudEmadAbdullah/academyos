import { ForbiddenException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ENTITLEMENTS, EntitlementKey } from 'src/shared/constants';
import { ResolvedBilling, hasRoom, isOpen } from '../utils/resolve-entitlements.util';
import { EntitlementMeters } from './entitlement-meters.service';
import { UNLIMITED } from '@academyos/constants';
import { BillingErrorCode, EntitlementKind } from '@academyos/enums';

@Injectable()
export class CheckEntitlementService {
  constructor(private readonly meters: EntitlementMeters) {}

  assertActive(billing: ResolvedBilling): void {
    if (billing.active) return;
    throw new ForbiddenException({
      code: BillingErrorCode.SUBSCRIPTION_REQUIRED,
      message: 'انتهت صلاحية باقتك. يُرجى الاشتراك لمتابعة العمل على منصّتك.',
      details: { plan: billing.planKey, planName: billing.planName, endedAt: billing.endsAt },
    });
  }

  assertFeature(billing: ResolvedBilling, key: EntitlementKey): void {
    if (isOpen(billing.values[key])) return;
    throw new ForbiddenException({
      code: BillingErrorCode.FEATURE_NOT_AVAILABLE,
      message: `«${ENTITLEMENTS[key].label.ar}» غير متاحة في باقتك الحالية.`,
      details: { entitlement: key, plan: billing.planKey },
    });
  }

  async assertLimit(platformId: string, billing: ResolvedBilling, key: EntitlementKey, delta = 1): Promise<void> {
    if (ENTITLEMENTS[key].kind !== EntitlementKind.LIMIT) {
      throw new InternalServerErrorException(`${key} مش حدّ — استعمل @RequireFeature أو ConsumeQuotaService`);
    }

    const limit = billing.values[key] as number;
    if (limit === UNLIMITED) return;
    if (limit === 0) this.assertFeature(billing, key);

    const meter = this.meters.get(key);
    if (!meter) {
      throw new InternalServerErrorException(`مفيش عدّاد متسجّل للحدّ ${key}`);
    }

    const used = await meter(platformId);
    if (hasRoom(limit, used, delta)) return;

    throw new ForbiddenException({
      code: BillingErrorCode.LIMIT_REACHED,
      message: `بلغت الحدّ الأقصى من «${ENTITLEMENTS[key].label.ar}» في باقتك (${used} من ${limit}).`,
      details: { entitlement: key, plan: billing.planKey, limit, used },
    });
  }
}
