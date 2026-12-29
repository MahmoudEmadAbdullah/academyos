const RENEW_TEACHER_CODE = `
  mutation RenewTeacherCode($invitation: ID!) {
    renewTeacherCode(invitation: $invitation) { success message code invitation { _id identifier expiresAt } }
  }
`

export default RENEW_TEACHER_CODE;
