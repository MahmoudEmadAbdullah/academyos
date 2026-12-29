import { LESSON_FIELDS } from "../course-fields";

const UPDATE_LESSON = `
  mutation UpdateLesson($input: ApiUpdateLessonInput!) {
    updateLesson(input: $input) {
      success
      message
      lesson { ${LESSON_FIELDS} }
    }
  }
`

export default UPDATE_LESSON;
