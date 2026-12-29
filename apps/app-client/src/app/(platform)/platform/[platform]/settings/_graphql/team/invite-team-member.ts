const INVITE_TEAM_MEMBER = `
  mutation InviteTeamMember($input: ApiInviteMemberInput!) {
    inviteTeamMember(input: $input) { success message link emailed invitation { _id identifier channel } }
  }
`

export default INVITE_TEAM_MEMBER;
