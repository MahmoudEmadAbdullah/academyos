const ORDERS_SUMMARY = `
  query OrdersSummary {
    ordersSummary { success message summary { awaitingReview paidCount revenue30dMinor currency } }
  }
`

export default ORDERS_SUMMARY;
