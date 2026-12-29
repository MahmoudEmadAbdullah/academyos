const DECIDE_AFFILIATE_REFERRAL = `
  mutation DecideAffiliateReferral($id: ID!, $decision: String!) {
    decideAffiliateReferral(id: $id, decision: $decision) { success message }
  }
`;

export default DECIDE_AFFILIATE_REFERRAL;
