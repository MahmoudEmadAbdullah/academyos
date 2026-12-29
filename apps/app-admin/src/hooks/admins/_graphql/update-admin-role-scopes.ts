const UPDATE_ADMIN_ROLE_SCOPES = `
  mutation UpdateAdminRoleScopes($id: ID!, $input: AdminUpdateRoleScopesInput!) {
    updateAdminRoleScopes(id: $id, input: $input) { success message }
  }
`;

export default UPDATE_ADMIN_ROLE_SCOPES;
