const ADMIN_USERS = `
  query AdminUsers($input: AdminFindAllAdminUsersInput) {
    adminUsers(input: $input) {
      data { _id fullname email phone avatarUrl lastSeen blocked adminRole { _id name scopes } }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default ADMIN_USERS;
