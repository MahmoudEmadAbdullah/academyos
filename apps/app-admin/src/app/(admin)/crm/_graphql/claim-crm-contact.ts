const CLAIM_CRM_CONTACT = `
  mutation ClaimCrmContact($id: ID!) {
    claimCrmContact(id: $id) { success message }
  }
`;

export default CLAIM_CRM_CONTACT;
