const SET_PRIMARY_DOMAIN = `
  mutation SetPrimaryPlatformDomain($id: ID!) {
    setPrimaryPlatformDomain(id: $id) { success message }
  }
`

export default SET_PRIMARY_DOMAIN;
