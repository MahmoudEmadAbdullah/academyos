const SAVE_QUESTION = `
  mutation SaveQuestion($input: ApiSaveQuestionInput!) {
    saveQuestion(input: $input) {
      success
      message
      id
    }
  }
`

export default SAVE_QUESTION;
