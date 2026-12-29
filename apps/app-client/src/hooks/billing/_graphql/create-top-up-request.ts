import { BILLING_TOP_UP_FIELDS } from './fields';

const CREATE_TOP_UP_REQUEST = `
  mutation CreateTopUpRequest($input: ApiCreateTopUpRequestInput!) {
    createTopUpRequest(input: $input) { success message request { ${BILLING_TOP_UP_FIELDS} } }
  }
`;

export default CREATE_TOP_UP_REQUEST;
