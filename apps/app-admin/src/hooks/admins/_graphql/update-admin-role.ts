const UPDATE_ADMIN_ROLE = `
  mutation UpdateAdminRole($id: ID!, $input: AdminUpdateRoleInput!) {
    updateAdminRole(id: $id, input: $input) { success message }
  }
`;

export default UPDATE_ADMIN_ROLE;
