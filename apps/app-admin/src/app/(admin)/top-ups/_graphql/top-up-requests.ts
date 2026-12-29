const TOP_UP_REQUESTS = `
  query TopUpRequests($status: BillingTopUpStatus, $page: Int, $limit: Int) {
    topUpRequests(status: $status, page: $page, limit: $limit) {
      total
      requests {
        _id amountMinor approvedMinor status purpose senderNumber reference rejectReason
        planKey planPeriod platform promoCode promoDiscountMinor proofUrl createdAt reviewedAt
        methodNumber methodLabel { ar en }
        user { _id name email phone }
      }
    }
  }
`;

export default TOP_UP_REQUESTS;
