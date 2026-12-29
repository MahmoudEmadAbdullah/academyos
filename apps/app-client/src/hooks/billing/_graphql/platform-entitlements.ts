import { BILLING_SUBSCRIPTION_FIELDS, BILLING_ENTITLEMENT_FIELDS } from './fields';

const PLATFORM_ENTITLEMENTS = `
  query PlatformEntitlements {
    platformEntitlements {
      success message
      subscription { ${BILLING_SUBSCRIPTION_FIELDS} }
      entitlements { ${BILLING_ENTITLEMENT_FIELDS} }
    }
  }
`;

export default PLATFORM_ENTITLEMENTS;
