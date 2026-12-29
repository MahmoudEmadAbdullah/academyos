import { BILLING_TOP_UP_FIELDS } from './fields';

const MY_TOP_UP_REQUESTS = `
  query MyTopUpRequests {
    myTopUpRequests { success message requests { ${BILLING_TOP_UP_FIELDS} } }
  }
`;

export default MY_TOP_UP_REQUESTS;
