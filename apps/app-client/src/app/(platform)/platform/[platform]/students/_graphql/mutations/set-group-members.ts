const SET_GROUP_MEMBERS = `
  mutation SetGroupMembers($input: ApiSetGroupMembersInput!) {
    setGroupMembers(input: $input) { success message affected }
  }
`

export default SET_GROUP_MEMBERS;
