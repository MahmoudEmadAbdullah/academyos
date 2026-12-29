const SAVE_QUESTION_BANK_FOLDER = `
  mutation SaveQuestionBankFolder($input: ApiSaveQuestionBankFolderInput!) {
    saveQuestionBankFolder(input: $input) { success message id }
  }
`

export default SAVE_QUESTION_BANK_FOLDER;
