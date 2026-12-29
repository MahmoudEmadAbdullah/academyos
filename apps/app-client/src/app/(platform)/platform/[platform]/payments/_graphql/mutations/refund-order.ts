const REFUND_ORDER = `
  mutation RefundOrder($order: ID!, $reason: String) {
    refundOrder(order: $order, reason: $reason) { success message order { _id status } }
  }
`

export default REFUND_ORDER;
