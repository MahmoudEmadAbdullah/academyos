const QUOTE_SUBSCRIPTION = `
  query QuoteSubscription($input: ApiSubscribeInput!) {
    quoteSubscription(input: $input) {
      success message
      quote { kind priceMinor creditMinor totalMinor discountMinor promoCode startsAt endsAt balanceMinor shortfallMinor }
    }
  }
`;

export default QUOTE_SUBSCRIPTION;
