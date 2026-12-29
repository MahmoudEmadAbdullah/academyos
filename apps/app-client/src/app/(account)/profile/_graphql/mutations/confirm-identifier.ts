const CONFIRM_IDENTIFIER = `
  mutation ConfirmIdentifier($input: ApiConfirmIdentifierInput!) {
    confirmIdentifier(input: $input) {
      success
      message
      user { _id fullname email phone emailVerified phoneVerified }
    }
  }
`;

export default CONFIRM_IDENTIFIER;
