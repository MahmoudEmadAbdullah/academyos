import { INSTALLATION_FIELDS } from "../payment-fields";

const INSTALL_PAYMENT_PROVIDER = `
  mutation InstallPaymentProvider($provider: ApiPaymentProviderKey!) {
    installPaymentProvider(provider: $provider) { success message installation { ${INSTALLATION_FIELDS} } }
  }
`

export default INSTALL_PAYMENT_PROVIDER;
