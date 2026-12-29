const PICKER_OFFERS = `
  query PickerOffers {
    platformOffers {
      success
      message
      currency
      offers { _id title scope priceMinor durationDays active course { title } courses { title } }
    }
  }
`

export default PICKER_OFFERS;
