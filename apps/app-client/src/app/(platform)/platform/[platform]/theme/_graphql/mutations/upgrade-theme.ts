const UPGRADE_THEME = `
  mutation UpgradeTheme($version: ID) {
    upgradeTheme(version: $version) {
      success
      message
      fromVersion
      toVersion
      keptSections
      dropped { page widget reason }
    }
  }
`

export default UPGRADE_THEME;
