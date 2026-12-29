const PAPER_STUDENT_CODES = `
  mutation PaperStudentCodes($exam: ID!) {
    paperStudentCodes(exam: $exam) {
      success
      message
      data { platformAccount name studentCode }
    }
  }
`

export default PAPER_STUDENT_CODES;
