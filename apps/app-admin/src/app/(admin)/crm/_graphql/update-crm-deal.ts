const UPDATE_CRM_DEAL = `
  mutation UpdateCrmDeal($id: ID!, $input: AdminCrmSaveDealInput!) {
    updateCrmDeal(id: $id, input: $input) { success message }
  }
`;

export default UPDATE_CRM_DEAL;
