const DECLINE_TEAM_INVITATION = `
  mutation DeclineTeamInvitation($input: ApiInvitationRefInput!) {
    declineTeamInvitation(input: $input) { success message }
  }
`

export default DECLINE_TEAM_INVITATION;
