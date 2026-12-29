import { BILLING_PAYMENT_FIELDS } from './fields';

const START_GATEWAY_PAYMENT = `
  mutation StartGatewayPayment($input: ApiStartGatewayPaymentInput!) {
    startGatewayPayment(input: $input) { success message checkoutUrl payment { ${BILLING_PAYMENT_FIELDS} } }
  }
`;

export default START_GATEWAY_PAYMENT;
