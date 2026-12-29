import { PLATFORM_STUDENT_FIELDS } from "../student-fields";

const SET_STUDENT_STATUS = `
  mutation SetStudentStatus($input: ApiSetStudentStatusInput!) {
    setStudentStatus(input: $input) {
      success
      message
      student { ${PLATFORM_STUDENT_FIELDS} }
    }
  }
`

export default SET_STUDENT_STATUS;
