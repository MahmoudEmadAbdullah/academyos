const TEAM_MEMBERS = `
  query TeamMembers {
    teamMembers { success message members { _id name email phone roleId roleTitle owner self manageable joinedAt } }
  }
`

export default TEAM_MEMBERS;
