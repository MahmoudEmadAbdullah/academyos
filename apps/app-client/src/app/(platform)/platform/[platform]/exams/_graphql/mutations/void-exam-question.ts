const VOID_EXAM_QUESTION = `
  mutation VoidExamQuestion($input: ApiVoidQuestionInput!) {
    voidExamQuestion(input: $input) {
      success
      message
      id
    }
  }
`

export default VOID_EXAM_QUESTION;
