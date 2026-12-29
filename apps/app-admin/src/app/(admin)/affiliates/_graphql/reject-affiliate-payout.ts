const REJECT_AFFILIATE_PAYOUT = `
  mutation RejectAffiliatePayout($id: ID!, $reason: String!) {
    rejectAffiliatePayout(id: $id, reason: $reason) { success message }
  }
`;

export default REJECT_AFFILIATE_PAYOUT;
