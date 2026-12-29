const CANCEL_STUDENT_INVITE = `
  mutation CancelStudentInvite($invite: ID!) {
    cancelStudentInvite(invite: $invite) { success message }
  }
`

export default CANCEL_STUDENT_INVITE;
