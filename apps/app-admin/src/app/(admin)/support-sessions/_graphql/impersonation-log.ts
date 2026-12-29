const IMPERSONATION_LOG = `
  query ImpersonationLog($input: AdminImpersonationLogInput) {
    impersonationLog(input: $input) {
      data {
        _id subdomain reason state ip requestedAt startedAt endedAt
        admin { _id fullname email phone }
        owner { _id fullname email phone }
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default IMPERSONATION_LOG;
