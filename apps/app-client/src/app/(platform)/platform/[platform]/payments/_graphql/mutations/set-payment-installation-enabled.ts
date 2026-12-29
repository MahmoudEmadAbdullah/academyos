const SET_PAYMENT_INSTALLATION_ENABLED = `
  mutation SetPaymentInstallationEnabled($installation: ID!, $enabled: Boolean!) {
    setPaymentInstallationEnabled(installation: $installation, enabled: $enabled) { success message installation { _id enabled } }
  }
`

export default SET_PAYMENT_INSTALLATION_ENABLED;
