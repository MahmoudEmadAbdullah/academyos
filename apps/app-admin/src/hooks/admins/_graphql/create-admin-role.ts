const CREATE_ADMIN_ROLE = `
  mutation CreateAdminRole($input: AdminCreateRoleInput!) {
    createAdminRole(input: $input) { success message role { _id } }
  }
`;

export default CREATE_ADMIN_ROLE;
