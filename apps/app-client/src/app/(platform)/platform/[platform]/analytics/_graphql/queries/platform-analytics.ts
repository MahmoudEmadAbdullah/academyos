const PLATFORM_ANALYTICS = `
  query PlatformAnalytics($period: AnalyticsPeriod!) {
    platformAnalytics(period: $period) {
      success
      message
      data {
        period
        from
        to
        currency
        totals { revenueMinor tuitionMinor counts { type count } }
        previous { revenueMinor tuitionMinor counts { type count } }
        days { day revenueMinor tuitionMinor counts { type count } }
        sources { source count }
        breakdowns { dimension rows { key count } }
      }
    }
  }
`

export default PLATFORM_ANALYTICS;
