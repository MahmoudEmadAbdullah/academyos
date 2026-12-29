export const PLANS = `
  query BillingPlans {
    billingPlans {
      plans {
        key kind order recommended visible subscribers
        name { ar en }
        description { ar en }
        prices { monthly quarterly yearly }
        features { ar en }
        entitlements { key kind group unit enabled limit label { ar en } }
      }
    }
    entitlementTexts { texts { scope key order label { ar en } } }
  }
`;

export const UPDATE_PLAN = `
  mutation UpdateBillingPlan($input: AdminUpdateBillingPlanInput!) { updateBillingPlan(input: $input) { success message plan { key } } }
`;

export const CREATE_PLAN = `
  mutation CreateBillingPlan($input: AdminCreateBillingPlanInput!) { createBillingPlan(input: $input) { success message plan { key } } }
`;
