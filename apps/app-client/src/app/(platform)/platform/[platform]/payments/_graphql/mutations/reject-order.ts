const REJECT_ORDER = `
  mutation RejectOrder($order: ID!, $reason: String!) {
    rejectOrder(order: $order, reason: $reason) { success message order { _id status } }
  }
`

export default REJECT_ORDER;
