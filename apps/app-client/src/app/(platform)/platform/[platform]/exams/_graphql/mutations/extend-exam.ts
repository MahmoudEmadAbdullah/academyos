const EXTEND_EXAM = `
  mutation ExtendExam($exam: ID!, $closesAt: DateTime!) {
    extendExam(exam: $exam, closesAt: $closesAt) {
      success
      message
      id
    }
  }
`

export default EXTEND_EXAM;
