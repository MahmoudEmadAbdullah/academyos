import { BILLING_PAYMENT_FIELDS } from './fields';

const MY_PAYMENT = `
  query MyPayment($payment: ID!) {
    myPayment(payment: $payment) { success message payment { ${BILLING_PAYMENT_FIELDS} } }
  }
`;

export default MY_PAYMENT;
