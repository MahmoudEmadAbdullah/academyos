import { PLATFORM_THEME_FIELDS } from "@/lib/graphql/theme-fields";

const UPDATE_THEME_SETTINGS = `
  mutation UpdateThemeSettings($input: ApiUpdateThemeSettingsInput!) {
    updateThemeSettings(input: $input) {
      success
      message
      platformTheme { ${PLATFORM_THEME_FIELDS} }
    }
  }
`

export default UPDATE_THEME_SETTINGS;
