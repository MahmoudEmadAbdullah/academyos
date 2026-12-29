import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ENTITLEMENTS, ENTITLEMENT_KEYS, EntitlementKey } from 'src/shared/constants';
import { EntitlementKind } from '@academyos/enums';

export type EntitlementMeter = (platformId: string) => Promise<number>;

@Injectable()
export class EntitlementMeters implements OnApplicationBootstrap {
  private readonly logger = new Logger(EntitlementMeters.name);
  private readonly meters = new Map<EntitlementKey, EntitlementMeter>();

  register(key: EntitlementKey, meter: EntitlementMeter): void {
    if (ENTITLEMENTS[key].kind !== EntitlementKind.LIMIT) {
      throw new Error(`العدّاد للحدود بس — ${key} مش حدّ`);
    }
    this.meters.set(key, meter);
  }

  get(key: EntitlementKey): EntitlementMeter | null {
    return this.meters.get(key) ?? null;
  }

  onApplicationBootstrap(): void {
    const missing = ENTITLEMENT_KEYS.filter(
      (key) => ENTITLEMENTS[key].kind === EntitlementKind.LIMIT && !this.meters.has(key),
    );
    if (missing.length) {
      this.logger.warn(`حدود من غير عدّاد — أي عملية عليها @ConsumeLimit هتترفض: ${missing.join(', ')}`);
    }
  }
}
