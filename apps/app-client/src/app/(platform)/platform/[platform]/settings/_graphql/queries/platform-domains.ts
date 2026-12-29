import { DOMAIN_FIELDS } from "../domain-fields";

const PLATFORM_DOMAINS = `
  query PlatformDomains {
    platformDomains {
      success
      message
      data { ${DOMAIN_FIELDS} }
    }
  }
`

export default PLATFORM_DOMAINS;
