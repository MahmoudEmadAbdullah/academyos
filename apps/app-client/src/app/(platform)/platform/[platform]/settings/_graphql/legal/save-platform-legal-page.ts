import { LEGAL_PAGE_FIELDS } from "./fields";

const SAVE_PLATFORM_LEGAL_PAGE = `
  mutation SavePlatformLegalPage($input: ApiSavePlatformLegalPageInput!) {
    savePlatformLegalPage(input: $input) {
      success
      message
      page { ${LEGAL_PAGE_FIELDS} }
    }
  }
`;

export default SAVE_PLATFORM_LEGAL_PAGE;
