import { INSTALLATION_FIELDS } from "../payment-fields";

const TEST_PAYMENT_INSTALLATION = `
  mutation TestPaymentInstallation($installation: ID!) {
    testPaymentInstallation(installation: $installation) { success message installation { ${INSTALLATION_FIELDS} } }
  }
`

export default TEST_PAYMENT_INSTALLATION;
