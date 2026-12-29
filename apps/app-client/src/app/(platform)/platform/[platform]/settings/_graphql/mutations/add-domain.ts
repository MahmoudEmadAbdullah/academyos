import { DOMAIN_FIELDS } from "../domain-fields";

const ADD_DOMAIN = `
  mutation AddPlatformDomain($domain: String!) {
    addPlatformDomain(domain: $domain) {
      success
      message
      domain { ${DOMAIN_FIELDS} }
    }
  }
`

export default ADD_DOMAIN;
