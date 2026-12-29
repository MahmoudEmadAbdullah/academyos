import { COURSE_FIELDS } from "../course-fields";

const CREATE_COURSE = `
  mutation CreateCourse($input: ApiCreateCourseInput!) {
    createCourse(input: $input) { success message course { ${COURSE_FIELDS} } }
  }
`

export default CREATE_COURSE;
