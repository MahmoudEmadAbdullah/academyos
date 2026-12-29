const REMOVE_TEAM_MEMBER = `
  mutation RemoveTeamMember($member: ID!) {
    removeTeamMember(member: $member) { success message }
  }
`

export default REMOVE_TEAM_MEMBER;
