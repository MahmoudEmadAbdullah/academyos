import { COURSE_OUTLINE_FIELDS } from "../course-fields";

const CREATE_LESSON = `
  mutation CreateLesson($input: ApiCreateLessonInput!) {
    createLesson(input: $input) { ${COURSE_OUTLINE_FIELDS} }
  }
`

export default CREATE_LESSON;
