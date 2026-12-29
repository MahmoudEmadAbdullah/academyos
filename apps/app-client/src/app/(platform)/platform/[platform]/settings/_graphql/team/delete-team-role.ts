const DELETE_TEAM_ROLE = `
  mutation DeleteTeamRole($role: ID!) {
    deleteTeamRole(role: $role) { success message }
  }
`

export default DELETE_TEAM_ROLE;
