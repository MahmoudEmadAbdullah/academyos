const ADMIN_ROLES = `
  query AdminRoles($input: AdminFindAllRolesInput) {
    adminRoles(input: $input) { data { _id name description scopes createdAt } }
  }
`;

export default ADMIN_ROLES;
