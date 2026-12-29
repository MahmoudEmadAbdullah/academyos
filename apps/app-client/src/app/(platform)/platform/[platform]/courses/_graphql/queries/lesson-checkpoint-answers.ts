const LESSON_CHECKPOINT_ANSWERS = `
  query LessonCheckpointAnswers($lesson: ID!) {
    lessonCheckpointAnswers(lesson: $lesson) {
      success
      message
      students {
        student { _id name phone }
        lastActivityAt
        answers {
          checkpoint
          attempts
          passed
          passedAt
          choices { option text correct at }
        }
      }
    }
  }
`

export default LESSON_CHECKPOINT_ANSWERS;
