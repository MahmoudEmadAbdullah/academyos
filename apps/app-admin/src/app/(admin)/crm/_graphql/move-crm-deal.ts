const MOVE_CRM_DEAL = `
  mutation MoveCrmDeal($id: ID!, $stage: String!) {
    moveCrmDeal(id: $id, stage: $stage) { success message }
  }
`;

export default MOVE_CRM_DEAL;
