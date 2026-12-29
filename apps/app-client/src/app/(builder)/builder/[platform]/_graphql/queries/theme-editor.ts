import { PAGE_FIELDS, WIDGET_FIELDS } from "@/lib/graphql/theme-fields";

const THEME_EDITOR = `
  query ThemeEditor {
    themeEditor {
      success
      message
      editor {
        platformTheme { isActive name }
        widgetCatalog { ${WIDGET_FIELDS} }
        settingsSchema
        designTokens
        settings
        hasUnpublishedChanges
        groupsOrder
        pages { ${PAGE_FIELDS} }
      }
    }
  }
`

export default THEME_EDITOR;
