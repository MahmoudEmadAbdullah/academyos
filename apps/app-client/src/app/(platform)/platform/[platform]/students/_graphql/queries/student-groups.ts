import { GROUP_FIELDS } from "../access-fields";

const STUDENT_GROUPS = `
  query StudentGroups {
    studentGroups { success message groups { ${GROUP_FIELDS} } }
  }
`

export default STUDENT_GROUPS;
