const UPDATE_AFFILIATE_TERMS = `
  mutation UpdateAffiliateTerms($input: AdminUpdateAffiliateTermsInput!) {
    updateAffiliateTerms(input: $input) { success message }
  }
`;

export default UPDATE_AFFILIATE_TERMS;
