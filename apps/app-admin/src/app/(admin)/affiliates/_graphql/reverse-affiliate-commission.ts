const REVERSE_AFFILIATE_COMMISSION = `
  mutation ReverseAffiliateCommission($id: ID!) {
    reverseAffiliateCommission(id: $id) { success message }
  }
`;

export default REVERSE_AFFILIATE_COMMISSION;
