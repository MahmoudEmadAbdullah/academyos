const START_IMPERSONATION = `
  mutation StartPlatformImpersonation($input: AdminStartImpersonationInput!) {
    startPlatformImpersonation(input: $input) { success message url expiresAt }
  }
`;

export default START_IMPERSONATION;
