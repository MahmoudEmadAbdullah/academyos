import { BILLING_ENTITLEMENT_FIELDS } from './fields';

const BILLING_PLANS = `
  query BillingPlans {
    billingPlans {
      success message
      plans {
        key kind recommended features { ar en }
        name { ar en } description { ar en }
        prices { monthly quarterly yearly }
        entitlements { ${BILLING_ENTITLEMENT_FIELDS} }
      }
    }
  }
`;

export default BILLING_PLANS;
