export const OFFER_FIELDS = `
  _id
  scid
  title
  scope
  course { _id title slug }
  courses { _id title slug }
  priceMinor
  earlyPriceMinor
  earlyEndsAt
  currentPriceMinor
  durationDays
  active
  position
`;
