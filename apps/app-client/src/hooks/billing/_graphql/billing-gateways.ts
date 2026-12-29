const BILLING_GATEWAYS = `
  query BillingGateways {
    billingGateways { success message gateways { key name methods } }
  }
`;

export default BILLING_GATEWAYS;
