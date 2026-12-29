import { MENU_FIELDS } from "../menu-fields";

const PLATFORM_MENUS = `
  query PlatformMenus {
    platformMenus { success message menus { ${MENU_FIELDS} } }
  }
`

export default PLATFORM_MENUS;
