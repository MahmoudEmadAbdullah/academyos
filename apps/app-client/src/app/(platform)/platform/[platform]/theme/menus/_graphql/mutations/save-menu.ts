import { MENU_FIELDS } from "../menu-fields";

const SAVE_MENU = `
  mutation SaveMenu($input: ApiSaveMenuInput!) {
    saveMenu(input: $input) { success message menu { ${MENU_FIELDS} } }
  }
`

export default SAVE_MENU;
