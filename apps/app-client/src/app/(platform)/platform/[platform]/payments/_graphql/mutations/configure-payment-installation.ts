import { INSTALLATION_FIELDS } from "../payment-fields";

const CONFIGURE_PAYMENT_INSTALLATION = `
  mutation ConfigurePaymentInstallation($input: ApiConfigurePaymentInput!) {
    configurePaymentInstallation(input: $input) { success message installation { ${INSTALLATION_FIELDS} } }
  }
`

export default CONFIGURE_PAYMENT_INSTALLATION;
