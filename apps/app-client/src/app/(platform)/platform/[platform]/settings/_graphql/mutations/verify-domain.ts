import { DOMAIN_FIELDS } from "../domain-fields";

const VERIFY_DOMAIN = `
  mutation VerifyPlatformDomain($id: ID!) {
    verifyPlatformDomain(id: $id) {
      success
      message
      domain { ${DOMAIN_FIELDS} }
    }
  }
`

export default VERIFY_DOMAIN;
