const PLATFORM_LANGUAGES = `
  query PlatformLanguages {
    platformLanguages {
      success
      message
      data {
        _id
        scid
        locale
        isDefault
        published
        language { _id code title nativeName rtl active displayOrder }
      }
    }
  }
`

export default PLATFORM_LANGUAGES;
