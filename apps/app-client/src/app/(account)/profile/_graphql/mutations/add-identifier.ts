const ADD_IDENTIFIER = `
  mutation AddIdentifier($input: ApiAddIdentifierInput!) {
    addIdentifier(input: $input) { success message token resent }
  }
`;

export default ADD_IDENTIFIER;
