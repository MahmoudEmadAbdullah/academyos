const QUESTION_BANKS = `
  query QuestionBanks($bank: ID, $folder: ID) {
    questionBanks(bank: $bank, folder: $folder) {
      success
      data { _id name description questions slots { type difficulty count } practiceEnabled practiceCourse course folder lessons createdAt }
    }
  }
`

export default QUESTION_BANKS;
