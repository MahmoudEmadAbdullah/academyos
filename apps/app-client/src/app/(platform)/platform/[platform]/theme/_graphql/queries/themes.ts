import { THEME_FIELDS } from "@/lib/graphql/theme-fields";

const THEMES = `
  query Themes {
    themes {
      success
      message
      data { ${THEME_FIELDS} }
    }
  }
`

export default THEMES;
