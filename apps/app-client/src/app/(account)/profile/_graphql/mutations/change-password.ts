const CHANGE_PASSWORD = `
  mutation ChangePassword($input: ApiChangePasswordInput!) {
    changePassword(input: $input) { success message revokedSessions }
  }
`;

export default CHANGE_PASSWORD;
