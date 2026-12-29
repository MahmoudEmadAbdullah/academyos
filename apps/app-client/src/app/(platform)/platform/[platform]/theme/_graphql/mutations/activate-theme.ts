import { PLATFORM_THEME_FIELDS } from "@/lib/graphql/theme-fields";

const ACTIVATE_THEME = `
  mutation ActivateTheme($input: ApiActivateThemeInput!) {
    activateTheme(input: $input) {
      success
      message
      platformTheme { ${PLATFORM_THEME_FIELDS} }
    }
  }
`

export default ACTIVATE_THEME;
