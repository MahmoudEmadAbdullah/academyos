const MARK_AFFILIATE_PAYOUT_PAID = `
  mutation MarkAffiliatePayoutPaid($id: ID!, $reference: String!) {
    markAffiliatePayoutPaid(id: $id, reference: $reference) { success message }
  }
`;

export default MARK_AFFILIATE_PAYOUT_PAID;
