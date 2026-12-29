const ASSIGN_CRM_CONTACTS = `
  mutation AssignCrmContacts($input: AdminCrmAssignInput!) {
    assignCrmContacts(input: $input) { success message data { assigned conflicted } }
  }
`;

export default ASSIGN_CRM_CONTACTS;
