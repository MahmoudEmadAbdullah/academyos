const SET_CRM_CONTACT_ARCHIVED = `
  mutation SetCrmContactArchived($id: ID!, $archived: Boolean!) {
    setCrmContactArchived(id: $id, archived: $archived) { success message }
  }
`;

export default SET_CRM_CONTACT_ARCHIVED;
