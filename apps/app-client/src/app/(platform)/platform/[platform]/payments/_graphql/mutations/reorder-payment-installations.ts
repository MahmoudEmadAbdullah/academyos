const REORDER_PAYMENT_INSTALLATIONS = `
  mutation ReorderPaymentInstallations($installations: [ID!]!) {
    reorderPaymentInstallations(installations: $installations) { success message }
  }
`

export default REORDER_PAYMENT_INSTALLATIONS;
