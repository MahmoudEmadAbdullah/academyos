const REVOKE_TEAM_INVITATION = `
  mutation RevokeTeamInvitation($invitation: ID!) {
    revokeTeamInvitation(invitation: $invitation) { success message }
  }
`

export default REVOKE_TEAM_INVITATION;
