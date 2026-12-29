const LOG_CRM_ACTIVITY = `
  mutation LogCrmActivity($input: AdminCrmLogActivityInput!) {
    logCrmActivity(input: $input) { success message id }
  }
`;

export default LOG_CRM_ACTIVITY;
