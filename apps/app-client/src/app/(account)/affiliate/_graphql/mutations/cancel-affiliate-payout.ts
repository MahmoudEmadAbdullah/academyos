const CANCEL_AFFILIATE_PAYOUT = `
  mutation CancelAffiliatePayout($id: ID!) {
    cancelAffiliatePayout(id: $id) { success message }
  }
`;

export default CANCEL_AFFILIATE_PAYOUT;
