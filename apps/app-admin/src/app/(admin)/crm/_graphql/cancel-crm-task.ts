const CANCEL_CRM_TASK = `
  mutation CancelCrmTask($id: ID!) {
    cancelCrmTask(id: $id) { success message }
  }
`;

export default CANCEL_CRM_TASK;
