import { TRANSLATION_ITEM_FIELDS } from "../translation-fields";

const TRANSLATION_ITEM = `
  query TranslationItem($locale: String!, $kind: ApiTranslationKind!, $id: ID!) {
    translationItem(locale: $locale, kind: $kind, id: $id) {
      success
      message
      item { ${TRANSLATION_ITEM_FIELDS} }
    }
  }
`

export default TRANSLATION_ITEM;
