import { BILLING_SUBSCRIPTION_FIELDS } from './fields';

const PLATFORM_SUBSCRIPTION = `
  query PlatformSubscription {
    platformSubscription { success message subscription { ${BILLING_SUBSCRIPTION_FIELDS} } }
  }
`;

export default PLATFORM_SUBSCRIPTION;
