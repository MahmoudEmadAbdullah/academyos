const USERS = `
  query Users($input: AdminFindUsersInput) {
    users(input: $input) {
      data {
        _id fullname avatarUrl email phone emailVerified phoneVerified blocked isAdmin internal platforms
        provider registerSource balanceMinor createdAt lastSeen
        utm { source medium campaign content term adset }
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default USERS;
