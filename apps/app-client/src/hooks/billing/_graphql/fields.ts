export const BILLING_SUBSCRIPTION_FIELDS = `
  state active expired planKey planName { ar en } startsAt endsAt isOwner
  period priceMinor autoRenew nextPlanKey nextPlanPeriod
`;

export const BILLING_ENTITLEMENT_FIELDS = `key kind group groupLabel { ar en } unit enabled limit used extra label { ar en }`;

export const BILLING_TOP_UP_FIELDS = `
  _id amountMinor approvedMinor status purpose senderNumber reference rejectReason planKey
  methodNumber methodLabel { ar en } createdAt reviewedAt
`;

export const BILLING_PAYMENT_FIELDS = `
  _id source purpose status method provider amountMinor feeMinor totalMinor currency planKey period promoCode
  subscribed pack { key name { ar en } amount } packAdded settled failureReason fulfillmentError checkoutUrl expiresAt paidAt createdAt
`;
