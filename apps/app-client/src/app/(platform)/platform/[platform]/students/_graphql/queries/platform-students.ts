import { PLATFORM_STUDENT_FIELDS } from "../student-fields";

const PLATFORM_STUDENTS = `
  query PlatformStudents($input: ApiFindPlatformStudentsInput) {
    platformStudents(input: $input) {
      success
      message
      data { ${PLATFORM_STUDENT_FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default PLATFORM_STUDENTS;
