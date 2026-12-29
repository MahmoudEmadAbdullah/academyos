const WITHDRAW_EXAM_RESULTS = `
  mutation WithdrawExamResults($exam: ID!, $reason: String!) {
    withdrawExamResults(exam: $exam, reason: $reason) {
      success
      message
      id
    }
  }
`

export default WITHDRAW_EXAM_RESULTS;
