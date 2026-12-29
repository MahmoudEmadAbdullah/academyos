const ACCEPT_TEAM_INVITATION = `
  mutation AcceptTeamInvitation($input: ApiInvitationRefInput!) {
    acceptTeamInvitation(input: $input) { success message platform }
  }
`

export default ACCEPT_TEAM_INVITATION;
