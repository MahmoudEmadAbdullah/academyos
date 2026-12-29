const MERGE_CRM_CONTACTS = `
  mutation MergeCrmContacts($source: ID!, $target: ID!) {
    mergeCrmContacts(source: $source, target: $target) { success message id }
  }
`;

export default MERGE_CRM_CONTACTS;
