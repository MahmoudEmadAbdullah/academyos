import { TRANSLATION_ITEM_FIELDS } from "../translation-fields";

const SAVE_TRANSLATIONS = `
  mutation SaveTranslations($input: ApiSaveTranslationsInput!) {
    saveTranslations(input: $input) {
      success
      message
      item { ${TRANSLATION_ITEM_FIELDS} }
    }
  }
`

export default SAVE_TRANSLATIONS;
