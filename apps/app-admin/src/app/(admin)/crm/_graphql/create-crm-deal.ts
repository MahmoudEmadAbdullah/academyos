const CREATE_CRM_DEAL = `
  mutation CreateCrmDeal($input: AdminCrmCreateDealInput!) {
    createCrmDeal(input: $input) { success message id }
  }
`;

export default CREATE_CRM_DEAL;
