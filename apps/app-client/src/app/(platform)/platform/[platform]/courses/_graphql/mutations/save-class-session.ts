const SAVE_CLASS_SESSION = `
  mutation SaveClassSession($input: ApiSaveClassSessionInput!) {
    saveClassSession(input: $input) { success message count }
  }
`;

export default SAVE_CLASS_SESSION;
