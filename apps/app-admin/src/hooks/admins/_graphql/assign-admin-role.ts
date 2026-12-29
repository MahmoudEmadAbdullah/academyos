const ASSIGN_ADMIN_ROLE = `
  mutation AssignAdminRole($input: AdminAssignRoleInput!) {
    assignAdminRole(input: $input) { success message }
  }
`;

export default ASSIGN_ADMIN_ROLE;
