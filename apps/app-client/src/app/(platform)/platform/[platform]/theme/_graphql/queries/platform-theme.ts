import { PLATFORM_THEME_FIELDS, WIDGET_FIELDS } from "@/lib/graphql/theme-fields";

const PLATFORM_THEME = `
  query PlatformTheme {
    platformTheme {
      success
      message
      platformTheme { ${PLATFORM_THEME_FIELDS} }
      widgetCatalog { ${WIDGET_FIELDS} }
      update { available currentVersion latestVersion }
    }
  }
`

export default PLATFORM_THEME;
