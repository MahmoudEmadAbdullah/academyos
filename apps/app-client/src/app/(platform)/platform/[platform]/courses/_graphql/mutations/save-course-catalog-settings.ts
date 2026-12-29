import { CATALOG_SETTINGS_FIELDS } from "../category-fields";

const SAVE_COURSE_CATALOG_SETTINGS = `
  mutation SaveCourseCatalogSettings($input: ApiSaveCourseCatalogSettingsInput!) {
    saveCourseCatalogSettings(input: $input) { success message settings { ${CATALOG_SETTINGS_FIELDS} } }
  }
`;

export default SAVE_COURSE_CATALOG_SETTINGS;
