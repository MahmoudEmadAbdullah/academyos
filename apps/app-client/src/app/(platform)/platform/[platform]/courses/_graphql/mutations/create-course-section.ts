import { COURSE_OUTLINE_FIELDS } from "../course-fields";

const CREATE_COURSE_SECTION = `
  mutation CreateCourseSection($input: ApiCreateCourseSectionInput!) {
    createCourseSection(input: $input) { ${COURSE_OUTLINE_FIELDS} }
  }
`

export default CREATE_COURSE_SECTION;
