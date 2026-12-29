const REVOKE_ACCESS = `
  mutation RevokeAccess($entitlement: ID!) {
    revokeAccess(entitlement: $entitlement) { success message }
  }
`

export default REVOKE_ACCESS;
