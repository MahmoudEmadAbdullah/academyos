const GATEWAY_PAYMENT_QUOTE = `
  query GatewayPaymentQuote($input: ApiStartGatewayPaymentInput!) {
    gatewayPaymentQuote(input: $input) { success message quote { amountMinor feeMinor totalMinor currency } }
  }
`;

export default GATEWAY_PAYMENT_QUOTE;
