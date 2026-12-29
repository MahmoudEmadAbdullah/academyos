import { AFFILIATE_PAYOUT_FIELDS, AFFILIATE_PROGRAM_FIELDS } from "../fields";

const MY_AFFILIATE = `
  query MyAffiliate {
    myAffiliate {
      program { ${AFFILIATE_PROGRAM_FIELDS} }
      affiliate { _id status rateBps holdDays minPayoutMinor termsAcceptedAt termsOutdated createdAt }
      totals { pendingMinor availableMinor onHoldMinor reservedMinor paidOutMinor earnedMinor }
      codes { _id code label active clicks signups converted createdAt }
      openPayout { ${AFFILIATE_PAYOUT_FIELDS} }
      lastPayoutTarget { method holderName phone }
    }
  }
`;

export default MY_AFFILIATE;
