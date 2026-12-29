const CREATE_CRM_CONTACT = `
  mutation CreateCrmContact($input: AdminCrmCreateContactInput!) {
    createCrmContact(input: $input) { success message id }
  }
`;

export default CREATE_CRM_CONTACT;
