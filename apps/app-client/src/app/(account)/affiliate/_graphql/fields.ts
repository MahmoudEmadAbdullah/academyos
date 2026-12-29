export const AFFILIATE_PROGRAM_FIELDS = `enabled rateBps holdDays minPayoutMinor cookieDays termsUpdatedAt`;

export const AFFILIATE_PAYOUT_FIELDS = `
  _id kind status amountMinor reference rejectReason paidAt createdAt
  target { method holderName phone }
`;
