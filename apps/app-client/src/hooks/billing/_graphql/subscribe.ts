import { BILLING_SUBSCRIPTION_FIELDS } from './fields';

const SUBSCRIBE = `
  mutation Subscribe($input: ApiSubscribeInput!) {
    subscribe(input: $input) {
      success message scheduled balanceMinor
      subscription { ${BILLING_SUBSCRIPTION_FIELDS} }
    }
  }
`;

export default SUBSCRIBE;
