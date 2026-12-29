const PUBLISH_THEME = `
  mutation PublishTheme {
    publishTheme {
      success
      message
      publishedPages
      publishedSettings
    }
  }
`

export default PUBLISH_THEME;
