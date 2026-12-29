import { COURSE_OUTLINE_FIELDS } from "../course-fields";

const DELETE_COURSE_SECTION = `
  mutation DeleteCourseSection($section: ID!) {
    deleteCourseSection(section: $section) { ${COURSE_OUTLINE_FIELDS} }
  }
`

export default DELETE_COURSE_SECTION;
