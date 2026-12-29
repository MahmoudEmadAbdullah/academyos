const LOSE_CRM_DEAL = `
  mutation LoseCrmDeal($id: ID!, $input: AdminCrmLoseDealInput!) {
    loseCrmDeal(id: $id, input: $input) { success message }
  }
`;

export default LOSE_CRM_DEAL;
