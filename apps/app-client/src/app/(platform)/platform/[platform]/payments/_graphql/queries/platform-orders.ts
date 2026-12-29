import { ORDER_FIELDS } from "../payment-fields";

const PLATFORM_ORDERS = `
  query PlatformOrders($input: ApiFindPlatformOrdersInput) {
    platformOrders(input: $input) {
      success
      message
      data { ${ORDER_FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default PLATFORM_ORDERS;
