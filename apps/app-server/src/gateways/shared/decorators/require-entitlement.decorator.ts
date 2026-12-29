import { SetMetadata } from '@nestjs/common';
import { EntitlementKey } from 'src/shared/constants';

export const REQUIRED_FEATURE_KEY = 'requiredFeature';
export const CONSUMED_LIMIT_KEY = 'consumedLimit';
export const BILLING_EXEMPT_KEY = 'billingExempt';

export const RequireFeature = (key: EntitlementKey) => SetMetadata(REQUIRED_FEATURE_KEY, key);

export const ConsumeLimit = (key: EntitlementKey) => SetMetadata(CONSUMED_LIMIT_KEY, key);

export const BillingExempt = () => SetMetadata(BILLING_EXEMPT_KEY, true);
