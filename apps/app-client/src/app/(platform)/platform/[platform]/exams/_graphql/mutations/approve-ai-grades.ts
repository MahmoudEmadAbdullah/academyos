const APPROVE_AI_GRADES = `
  mutation ApproveAiGrades($exam: ID!, $source: ID) {
    approveAiGrades(exam: $exam, source: $source) {
      success
      message
      id
    }
  }
`

export default APPROVE_AI_GRADES;
