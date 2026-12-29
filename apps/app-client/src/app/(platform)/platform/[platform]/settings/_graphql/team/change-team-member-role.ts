const CHANGE_TEAM_MEMBER_ROLE = `
  mutation ChangeTeamMemberRole($member: ID!, $role: ID!) {
    changeTeamMemberRole(member: $member, role: $role) { success message }
  }
`

export default CHANGE_TEAM_MEMBER_ROLE;
