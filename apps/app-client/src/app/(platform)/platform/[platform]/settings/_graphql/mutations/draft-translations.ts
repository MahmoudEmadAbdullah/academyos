import { TRANSLATION_ITEM_FIELDS } from "../translation-fields";

const DRAFT_TRANSLATIONS = `
  mutation DraftTranslations($locale: String!, $kind: ApiTranslationKind!, $id: ID!) {
    draftTranslations(locale: $locale, kind: $kind, id: $id) {
      success
      message
      item { ${TRANSLATION_ITEM_FIELDS} }
    }
  }
`

export default DRAFT_TRANSLATIONS;
