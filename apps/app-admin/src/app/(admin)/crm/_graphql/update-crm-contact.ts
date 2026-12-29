const UPDATE_CRM_CONTACT = `
  mutation UpdateCrmContact($id: ID!, $input: AdminCrmUpdateContactInput!) {
    updateCrmContact(id: $id, input: $input) { success message }
  }
`;

export default UPDATE_CRM_CONTACT;
