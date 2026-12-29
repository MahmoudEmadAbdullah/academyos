const REMOVE_DOMAIN = `
  mutation RemovePlatformDomain($id: ID!) {
    removePlatformDomain(id: $id) { success message }
  }
`

export default REMOVE_DOMAIN;
