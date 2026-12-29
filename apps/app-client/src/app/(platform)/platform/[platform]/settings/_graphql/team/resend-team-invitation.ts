const RESEND_TEAM_INVITATION = `
  mutation ResendTeamInvitation($invitation: ID!) {
    resendTeamInvitation(invitation: $invitation) { success message link emailed invitation { _id identifier channel } }
  }
`

export default RESEND_TEAM_INVITATION;
