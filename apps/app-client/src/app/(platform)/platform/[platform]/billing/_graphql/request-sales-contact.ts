const REQUEST_SALES_CONTACT = `
  mutation RequestSalesContact($input: ApiRequestSalesContactInput!) {
    requestSalesContact(input: $input) { success message }
  }
`;

export default REQUEST_SALES_CONTACT;
