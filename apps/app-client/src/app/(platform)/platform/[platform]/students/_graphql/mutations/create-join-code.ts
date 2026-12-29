import { JOIN_CODE_FIELDS } from "../access-fields";

const CREATE_JOIN_CODE = `
  mutation CreateJoinCode($input: ApiCreateJoinCodeInput!) {
    createJoinCode(input: $input) { success message code { ${JOIN_CODE_FIELDS} } }
  }
`

export default CREATE_JOIN_CODE;
