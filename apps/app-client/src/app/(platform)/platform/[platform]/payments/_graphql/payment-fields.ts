export const INSTALLATION_FIELDS = `
  _id
  scid
  provider
  label
  values { key value }
  secrets { key hint }
  configured
  enabled
  position
  lastTestedAt
  lastTestOk
  lastTestError
  lastWebhookAt
  webhookUrl
  returnUrl
`;

export const ORDER_FIELDS = `
  _id
  scid
  code
  status
  snapshot { title scope courseTitle courseTitles durationDays amountMinor currency }
  method { provider kind name brandColor brandMark logo }
  student { _id name email phone }
  proof { _id senderNumber reference amountMinor note status createdAt reviewedAt receiptUrl }
  expiresAt
  paidAt
  rejectionReason
  refundReason
  createdAt
`;
