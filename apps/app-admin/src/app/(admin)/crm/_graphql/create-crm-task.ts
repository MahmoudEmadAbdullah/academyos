const CREATE_CRM_TASK = `
  mutation CreateCrmTask($input: AdminCrmCreateTaskInput!) {
    createCrmTask(input: $input) { success message id }
  }
`;

export default CREATE_CRM_TASK;
