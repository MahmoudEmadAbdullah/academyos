import { JOIN_CODE_FIELDS } from "../access-fields";

const DISABLE_JOIN_CODE = `
  mutation DisableJoinCode($code: ID!) {
    disableJoinCode(code: $code) { success message code { ${JOIN_CODE_FIELDS} } }
  }
`

export default DISABLE_JOIN_CODE;
