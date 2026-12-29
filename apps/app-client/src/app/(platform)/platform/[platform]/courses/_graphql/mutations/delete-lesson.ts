import { COURSE_OUTLINE_FIELDS } from "../course-fields";

const DELETE_LESSON = `
  mutation DeleteLesson($lesson: ID!) {
    deleteLesson(lesson: $lesson) { ${COURSE_OUTLINE_FIELDS} }
  }
`

export default DELETE_LESSON;
