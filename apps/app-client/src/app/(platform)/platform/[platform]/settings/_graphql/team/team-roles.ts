const TEAM_ROLES = `
  query TeamRoles {
    teamRoles { success message maxRoles roles { _id title description actions system members editable assignable } }
  }
`

export default TEAM_ROLES;
