const ADMIN_CANDIDATE = `
  query AdminCandidate($identifier: String!) {
    adminCandidate(identifier: $identifier) { message user { _id fullname email phone avatarUrl lastSeen blocked adminRole { _id name scopes } } }
  }
`;

export default ADMIN_CANDIDATE;
