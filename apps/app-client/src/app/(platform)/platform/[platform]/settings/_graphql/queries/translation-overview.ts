const TRANSLATION_OVERVIEW = `
  query TranslationOverview($locale: String!) {
    translationOverview(locale: $locale) {
      success
      message
      from
      to
      totals { total done draft outdated missing }
      items { kind id title total done draft outdated missing }
    }
  }
`

export default TRANSLATION_OVERVIEW;
