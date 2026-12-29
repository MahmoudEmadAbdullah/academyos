const TOP_UP_COUNTS = `
  query TopUpCounts {
    pending: topUpRequests(status: AWAITING_REVIEW, limit: 1) { total }
    approved: topUpRequests(status: APPROVED, limit: 1) { total }
    rejected: topUpRequests(status: REJECTED, limit: 1) { total }
    cancelled: topUpRequests(status: CANCELLED, limit: 1) { total }
  }
`;

export default TOP_UP_COUNTS;
