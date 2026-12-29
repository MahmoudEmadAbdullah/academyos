export const SUBSCRIPTIONS = `
  query Subscriptions($input: AdminFindSubscriptionsInput) {
    subscriptions(input: $input) {
      data {
        _id planKey period state startsAt endsAt daysLeft autoRenew source
        planName { ar en }
        platform { _id name subdomain owner { _id fullname email phone } }
      }
      counts { all paid trial expired expiring }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export const GRANT_PLANS = `
  query GrantPlans { billingPlans { plans { key kind order name { ar en } prices { monthly quarterly yearly } } } }
`;

export const GRANT_SUBSCRIPTION = `
  mutation GrantPlatformSubscription($input: AdminGrantSubscriptionInput!) {
    grantPlatformSubscription(input: $input) { success message subscription { _id planKey endsAt payment } }
  }
`;
