const DELETE_EXAM = `
  mutation DeleteExam($exam: ID!) {
    deleteExam(exam: $exam) {
      success
      message
      id
    }
  }
`

export default DELETE_EXAM;
