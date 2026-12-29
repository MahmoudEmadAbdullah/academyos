const UNINSTALL_PAYMENT_INSTALLATION = `
  mutation UninstallPaymentInstallation($installation: ID!) {
    uninstallPaymentInstallation(installation: $installation) { success message }
  }
`

export default UNINSTALL_PAYMENT_INSTALLATION;
