const REVIEW_TOP_UP_REQUEST = `
  mutation ReviewTopUpRequest($input: AdminReviewTopUpInput!) {
    reviewTopUpRequest(input: $input) {
      success message balanceMinor subscribed subscribeError
      request { _id status approvedMinor rejectReason reviewedAt }
    }
  }
`;

export default REVIEW_TOP_UP_REQUEST;
