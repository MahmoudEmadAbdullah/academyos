import { ENTITLEMENT_FIELDS, GROUP_FIELDS, JOIN_CODE_FIELDS } from "../access-fields";

const STUDENT_GROUP = `
  query StudentGroup($group: ID!) {
    studentGroup(group: $group) {
      success
      message
      group { ${GROUP_FIELDS} }
      grants { ${ENTITLEMENT_FIELDS} }
      codes { ${JOIN_CODE_FIELDS} }
    }
  }
`

export default STUDENT_GROUP;
