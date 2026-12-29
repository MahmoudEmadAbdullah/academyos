import { COURSE_FIELDS } from "../course-fields";

const UPDATE_COURSE = `
  mutation UpdateCourse($input: ApiUpdateCourseInput!) {
    updateCourse(input: $input) { success message course { ${COURSE_FIELDS} } }
  }
`

export default UPDATE_COURSE;
