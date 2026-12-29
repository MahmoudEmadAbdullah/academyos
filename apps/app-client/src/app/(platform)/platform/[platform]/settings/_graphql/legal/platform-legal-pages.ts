import { LEGAL_PAGE_FIELDS } from "./fields";

const PLATFORM_LEGAL_PAGES = `
  query PlatformLegalPages {
    platformLegalPages {
      success
      message
      locale
      pages { key href page { ${LEGAL_PAGE_FIELDS} } }
    }
  }
`;

export default PLATFORM_LEGAL_PAGES;
