import { ORDER_FIELDS } from "../payment-fields";

const PLATFORM_ORDER = `
  query PlatformOrder($order: ID!) {
    platformOrder(order: $order) {
      success
      message
      order { ${ORDER_FIELDS} }
      proofs { _id senderNumber reference amountMinor note status createdAt reviewedAt receiptUrl }
      events { at kind note }
    }
  }
`

export default PLATFORM_ORDER;
