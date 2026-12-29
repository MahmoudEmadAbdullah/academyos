const EDIT_CRM_ACTIVITY = `
  mutation EditCrmActivity($id: ID!, $body: String!) {
    editCrmActivity(id: $id, body: $body) { success message }
  }
`;

export default EDIT_CRM_ACTIVITY;
