import { COURSE_OUTLINE_FIELDS } from "../course-fields";

const RENAME_COURSE_SECTION = `
  mutation RenameCourseSection($section: ID!, $title: String!) {
    renameCourseSection(section: $section, title: $title) { ${COURSE_OUTLINE_FIELDS} }
  }
`

export default RENAME_COURSE_SECTION;
