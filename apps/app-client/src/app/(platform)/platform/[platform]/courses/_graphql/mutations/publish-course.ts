import { COURSE_FIELDS } from "../course-fields";

const PUBLISH_COURSE = `
  mutation PublishCourse($course: ID!, $publish: Boolean!) {
    publishCourse(course: $course, publish: $publish) { success message course { ${COURSE_FIELDS} } }
  }
`

export default PUBLISH_COURSE;
