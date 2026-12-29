const PLATFORM_LEGAL_TEMPLATE = `
  query PlatformLegalTemplate($key: String!) {
    platformLegalTemplate(key: $key) {
      success
      message
      title
      headline
      lead
      sections { title body }
    }
  }
`;

export default PLATFORM_LEGAL_TEMPLATE;
