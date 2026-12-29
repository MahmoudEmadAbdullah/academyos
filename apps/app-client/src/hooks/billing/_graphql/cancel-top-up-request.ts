import { BILLING_TOP_UP_FIELDS } from './fields';

const CANCEL_TOP_UP_REQUEST = `
  mutation CancelTopUpRequest($request: ID!) {
    cancelTopUpRequest(request: $request) { success message request { ${BILLING_TOP_UP_FIELDS} } }
  }
`;

export default CANCEL_TOP_UP_REQUEST;
