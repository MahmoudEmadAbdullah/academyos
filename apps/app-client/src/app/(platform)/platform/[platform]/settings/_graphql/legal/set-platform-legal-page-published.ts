import { LEGAL_PAGE_FIELDS } from "./fields";

const SET_PLATFORM_LEGAL_PAGE_PUBLISHED = `
  mutation SetPlatformLegalPagePublished($key: String!, $published: Boolean!) {
    setPlatformLegalPagePublished(key: $key, published: $published) {
      success
      message
      page { ${LEGAL_PAGE_FIELDS} }
    }
  }
`;

export default SET_PLATFORM_LEGAL_PAGE_PUBLISHED;
