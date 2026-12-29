const THEME_PREVIEW_LINK = `
  query ThemePreviewLink($path: String, $platformTheme: ID) {
    themePreviewLink(path: $path, platformTheme: $platformTheme) {
      success
      message
      url
      token
      expiresInSec
    }
  }
`

export default THEME_PREVIEW_LINK;
