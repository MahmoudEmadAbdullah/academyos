export const CANCEL_CLASS_SESSION = `
  mutation CancelClassSession($id: ID!, $reason: String!) {
    cancelClassSession(id: $id, reason: $reason) { success message }
  }
`;

export const RESTORE_CLASS_SESSION = `
  mutation RestoreClassSession($id: ID!) {
    restoreClassSession(id: $id) { success message }
  }
`;

export const RESCHEDULE_CLASS_SESSION = `
  mutation RescheduleClassSession($id: ID!, $startsAt: DateTime!, $reason: String) {
    rescheduleClassSession(id: $id, startsAt: $startsAt, reason: $reason) { success message count }
  }
`;
