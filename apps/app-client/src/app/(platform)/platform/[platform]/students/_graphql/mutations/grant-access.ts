import { ENTITLEMENT_FIELDS } from "../access-fields";

const GRANT_ACCESS = `
  mutation GrantAccess($input: ApiGrantAccessInput!) {
    grantAccess(input: $input) { success message entitlement { ${ENTITLEMENT_FIELDS} } }
  }
`

export default GRANT_ACCESS;
