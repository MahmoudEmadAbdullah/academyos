const DISCARD_THEME_CHANGES = `
  mutation DiscardThemeChanges {
    discardThemeChanges {
      success
      message
      discardedPages
    }
  }
`

export default DISCARD_THEME_CHANGES;
