const PLATFORM_INSIGHTS = `
  query PlatformInsights($limit: Int) {
    platformInsights(limit: $limit) {
      success
      message
      data {
        _id
        source
        periodStart
        periodEnd
        stage
        scores { overall content traffic conversion engagement completion }
        summary { ar en }
        insights { title { ar en } description { ar en } severity }
        recommendations { title { ar en } reason { ar en } action }
        createdAt
      }
    }
  }
`

export default PLATFORM_INSIGHTS;
