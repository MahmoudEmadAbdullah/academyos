import { COURSE_FIELDS } from "../course-fields";

const PLATFORM_COURSES = `
  query PlatformCourses($input: ApiFindCoursesInput) {
    platformCourses(input: $input) {
      success
      message
      data { ${COURSE_FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default PLATFORM_COURSES;
