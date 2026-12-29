import { Injectable } from '@nestjs/common';
import { EntitlementKey } from 'src/shared/constants';
import { isOpen } from '../utils/resolve-entitlements.util';
import { CheckEntitlementService } from './check-entitlement.service';
import { ConsumeQuotaService } from './consume-quota.service';
import { BillablePlatform, ResolvePlatformBillingService } from './resolve-platform-billing.service';

@Injectable()
export class PlatformEntitlementsService {
  constructor(
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
    private readonly checkEntitlementService: CheckEntitlementService,
    private readonly consumeQuotaService: ConsumeQuotaService,
  ) {}

  async requireActive(platform: BillablePlatform): Promise<void> {
    this.checkEntitlementService.assertActive(await this.resolvePlatformBillingService.execute(platform));
  }

  async isActive(platform: BillablePlatform): Promise<boolean> {
    return (await this.resolvePlatformBillingService.execute(platform)).active;
  }

  async hasFeature(platform: BillablePlatform, key: EntitlementKey): Promise<boolean> {
    return isOpen((await this.resolvePlatformBillingService.execute(platform)).values[key]);
  }

  async requireFeature(platform: BillablePlatform, key: EntitlementKey): Promise<void> {
    this.checkEntitlementService.assertFeature(await this.resolvePlatformBillingService.execute(platform), key);
  }

  async requireLimit(platform: BillablePlatform, key: EntitlementKey, delta = 1): Promise<void> {
    const billing = await this.resolvePlatformBillingService.execute(platform);
    await this.checkEntitlementService.assertLimit(String(platform._id), billing, key, delta);
  }

  async limitOf(platform: BillablePlatform, key: EntitlementKey): Promise<number> {
    const value = (await this.resolvePlatformBillingService.execute(platform)).values[key];
    return typeof value === 'number' ? value : 0;
  }

  async consumeQuota(platform: BillablePlatform, key: EntitlementKey, amount = 1): Promise<void> {
    const billing = await this.resolvePlatformBillingService.execute(platform);
    await this.consumeQuotaService.execute(String(platform._id), billing, key, amount);
  }
}
