const CREATE_AFFILIATE_CODE = `
  mutation CreateAffiliateCode($input: ApiCreateAffiliateCodeInput!) {
    createAffiliateCode(input: $input) { success message code { _id code } }
  }
`;

export default CREATE_AFFILIATE_CODE;
