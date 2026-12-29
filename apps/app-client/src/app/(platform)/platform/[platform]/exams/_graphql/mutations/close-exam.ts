const CLOSE_EXAM = `
  mutation CloseExam($exam: ID!) {
    closeExam(exam: $exam) {
      success
      message
      id
    }
  }
`

export default CLOSE_EXAM;
