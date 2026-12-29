export const IDENTITY = `_id fullname email phone`;

export const AFFILIATE_FIELDS = `
  _id status rateBps holdDays minPayoutMinor statusReason statusAt termsAcceptedAt signups converted createdAt
  user { ${IDENTITY} }
  totals { pendingMinor availableMinor onHoldMinor reservedMinor paidOutMinor reversedMinor earnedMinor }
`;

export const REFERRAL_FIELDS = `
  _id code via review flags rateBps holdDays convertedAt createdAt
  referred { ${IDENTITY} }
`;

export const PAYOUT_FIELDS = `
  _id affiliate kind status amountMinor reference rejectReason paidAt rejectedAt createdAt
  user { ${IDENTITY} }
  handledBy { ${IDENTITY} }
  target { method holderName phone }
`;

export const PROGRAM_FIELDS = `enabled rateBps holdDays minPayoutMinor cookieDays updatedAt`;
