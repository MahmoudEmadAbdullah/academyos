const PUBLISH_EXAM = `
  mutation PublishExam($exam: ID!) {
    publishExam(exam: $exam) {
      success
      message
      id
    }
  }
`

export default PUBLISH_EXAM;
