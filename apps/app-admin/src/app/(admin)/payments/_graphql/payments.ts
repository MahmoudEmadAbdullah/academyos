export const BILLING_PAYMENTS = `
  query BillingPayments($input: AdminFindPaymentsInput) {
    billingPayments(input: $input) {
      success message
      totals { paidMinor feesMinor attention }
      pagination { page limit totalItems totalPages hasNext hasPrev }
      data {
        _id source purpose status method provider amountMinor feeMinor totalMinor currency
        planKey period promoCode packName { ar en } subscription topUpRequest reason providerTransactionId
        failureReason fulfillmentError paidAt fulfilledAt createdAt
        user { _id fullname email phone }
        platform { _id name subdomain }
        actor { _id fullname }
      }
    }
  }
`;
