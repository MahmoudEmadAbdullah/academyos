const SET_AFFILIATE_STATUS = `
  mutation SetAffiliateStatus($input: AdminSetAffiliateStatusInput!) {
    setAffiliateStatus(input: $input) { success message }
  }
`;

export default SET_AFFILIATE_STATUS;
