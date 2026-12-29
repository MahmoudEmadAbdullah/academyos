const ABANDONED_CHECKOUTS = `
  query AbandonedCheckouts {
    abandonedCheckouts {
      success
      message
      autoRemind
      cooldownDays
      windowDays
      summary { count amountMinor recoveredCount recoveredMinor currency }
      checkouts {
        order code platformAccount title amountMinor currency couponCode createdAt expired lastNudgeAt
        method { provider kind name brandColor brandMark logo }
        contact { name email phone }
      }
    }
  }
`

export default ABANDONED_CHECKOUTS;
