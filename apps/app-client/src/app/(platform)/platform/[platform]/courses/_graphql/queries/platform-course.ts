import { COURSE_OUTLINE_FIELDS } from "../course-fields";

const PLATFORM_COURSE = `
  query PlatformCourse($course: ID!) {
    platformCourse(course: $course) { ${COURSE_OUTLINE_FIELDS} }
  }
`

export default PLATFORM_COURSE;
