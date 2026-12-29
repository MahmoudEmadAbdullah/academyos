const COMPLETE_CRM_TASK = `
  mutation CompleteCrmTask($id: ID!) {
    completeCrmTask(id: $id) { success message }
  }
`;

export default COMPLETE_CRM_TASK;
