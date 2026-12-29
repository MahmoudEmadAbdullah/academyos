const UPDATE_CRM_REP = `
  mutation UpdateCrmRep($id: ID!, $input: AdminCrmSaveRepInput!) {
    updateCrmRep(id: $id, input: $input) { success message }
  }
`;

export default UPDATE_CRM_REP;
