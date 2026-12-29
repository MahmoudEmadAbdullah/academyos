const SET_AFFILIATE_CODE_ACTIVE = `
  mutation SetAffiliateCodeActive($id: ID!, $active: Boolean!) {
    setAffiliateCodeActive(id: $id, active: $active) { success message code { _id active } }
  }
`;

export default SET_AFFILIATE_CODE_ACTIVE;
