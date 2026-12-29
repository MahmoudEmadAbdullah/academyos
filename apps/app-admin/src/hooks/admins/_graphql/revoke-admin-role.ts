const REVOKE_ADMIN_ROLE = `
  mutation RevokeAdminRole($user: ID!) {
    revokeAdminRole(user: $user) { success message }
  }
`;

export default REVOKE_ADMIN_ROLE;
