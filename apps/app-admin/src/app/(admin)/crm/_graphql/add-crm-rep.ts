const ADD_CRM_REP = `
  mutation AddCrmRep($userId: ID!, $input: AdminCrmSaveRepInput) {
    addCrmRep(userId: $userId, input: $input) { success message }
  }
`;

export default ADD_CRM_REP;
