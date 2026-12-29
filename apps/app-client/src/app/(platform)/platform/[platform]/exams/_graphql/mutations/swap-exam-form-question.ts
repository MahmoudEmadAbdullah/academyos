const SWAP_EXAM_FORM_QUESTION = `
  mutation SwapExamFormQuestion($exam: ID!, $index: Int!, $question: ID!) {
    swapExamFormQuestion(exam: $exam, index: $index, question: $question) {
      success
      message
      id
    }
  }
`

export default SWAP_EXAM_FORM_QUESTION;
