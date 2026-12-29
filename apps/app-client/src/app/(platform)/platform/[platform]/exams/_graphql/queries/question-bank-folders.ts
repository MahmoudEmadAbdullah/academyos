const QUESTION_BANK_FOLDERS = `
  query QuestionBankFolders {
    questionBankFolders {
      success
      data { _id name description course courseTitle banks questions lessonsCovered lessonsTotal practice updatedAt }
    }
  }
`

export default QUESTION_BANK_FOLDERS;
