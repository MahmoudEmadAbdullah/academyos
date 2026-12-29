const DELETE_QUESTION_BANK_FOLDER = `
  mutation DeleteQuestionBankFolder($folder: ID!) {
    deleteQuestionBankFolder(folder: $folder) { success message }
  }
`

export default DELETE_QUESTION_BANK_FOLDER;
