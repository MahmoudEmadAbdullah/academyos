const TOGGLE_DOMAIN = `
  mutation TogglePlatformDomain($input: ApiTogglePlatformDomainInput!) {
    togglePlatformDomain(input: $input) { success message }
  }
`

export default TOGGLE_DOMAIN;
