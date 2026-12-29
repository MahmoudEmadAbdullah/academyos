import { AFFILIATE_FIELDS, PAYOUT_FIELDS, REFERRAL_FIELDS } from "./fields";

const AFFILIATE = `
  query Affiliate($id: ID!) {
    affiliate(id: $id) {
      affiliate { ${AFFILIATE_FIELDS} }
      effectiveHoldDays
      effectiveMinPayoutMinor
      codes { _id code label active createdAt }
      referrals { ${REFERRAL_FIELDS} }
      commissions { _id referral kind state chargeMinor baseMinor rateBps amountMinor holdUntil reverseReason createdAt }
      payouts { ${PAYOUT_FIELDS} }
    }
  }
`;

export default AFFILIATE;
