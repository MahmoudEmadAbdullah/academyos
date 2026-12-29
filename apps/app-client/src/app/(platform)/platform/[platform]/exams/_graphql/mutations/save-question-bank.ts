const SAVE_QUESTION_BANK = `
  mutation SaveQuestionBank($input: ApiSaveQuestionBankInput!) {
    saveQuestionBank(input: $input) {
      success
      message
      id
    }
  }
`

export default SAVE_QUESTION_BANK;
