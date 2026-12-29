import { BILLING_SUBSCRIPTION_FIELDS } from './fields';

const SET_AUTO_RENEW = `
  mutation SetSubscriptionAutoRenew($enabled: Boolean!) {
    setSubscriptionAutoRenew(enabled: $enabled) {
      success message
      subscription { ${BILLING_SUBSCRIPTION_FIELDS} }
    }
  }
`;

export default SET_AUTO_RENEW;
