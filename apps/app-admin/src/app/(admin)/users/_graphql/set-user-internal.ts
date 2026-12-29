const SET_USER_INTERNAL = `
  mutation SetUserInternal($input: AdminSetUserInternalInput!) {
    setUserInternal(input: $input) { success message }
  }
`;

export default SET_USER_INTERNAL;
