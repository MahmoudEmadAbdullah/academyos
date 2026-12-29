const RESCHEDULE_CRM_TASK = `
  mutation RescheduleCrmTask($id: ID!, $dueAt: DateTime!) {
    rescheduleCrmTask(id: $id, dueAt: $dueAt) { success message }
  }
`;

export default RESCHEDULE_CRM_TASK;
