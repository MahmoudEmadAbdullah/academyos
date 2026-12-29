const DELETE_QUESTION_BANK = `
  mutation DeleteQuestionBank($bank: ID!) {
    deleteQuestionBank(bank: $bank) {
      success
      message
      id
    }
  }
`

export default DELETE_QUESTION_BANK;
