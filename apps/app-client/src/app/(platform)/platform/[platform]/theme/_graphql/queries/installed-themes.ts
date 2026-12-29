import { INSTALLED_THEME_FIELDS } from "@/lib/graphql/theme-fields";

const INSTALLED_THEMES = `
  query InstalledThemes {
    installedThemes {
      success
      message
      data { ${INSTALLED_THEME_FIELDS} }
    }
  }
`

export default INSTALLED_THEMES;
