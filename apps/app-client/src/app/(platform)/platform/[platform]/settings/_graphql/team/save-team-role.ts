const SAVE_TEAM_ROLE = `
  mutation SaveTeamRole($input: ApiSaveTeamRoleInput!) {
    saveTeamRole(input: $input) { success message role { _id title } }
  }
`

export default SAVE_TEAM_ROLE;
