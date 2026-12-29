import { ENTITLEMENT_FIELDS, GROUP_FIELDS } from "../access-fields";

const STUDENT_ACCESS = `
  query StudentAccess($student: ID!) {
    studentAccess(student: $student) {
      success
      message
      groups { ${GROUP_FIELDS} }
      grants { ${ENTITLEMENT_FIELDS} }
      memberships { group groupName startsAt endsAt source endReason }
    }
  }
`

export default STUDENT_ACCESS;
