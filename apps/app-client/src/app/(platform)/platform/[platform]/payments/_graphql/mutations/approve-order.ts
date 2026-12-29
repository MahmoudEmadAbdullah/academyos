const APPROVE_ORDER = `
  mutation ApproveOrder($order: ID!) {
    approveOrder(order: $order) { success message order { _id status } }
  }
`

export default APPROVE_ORDER;
