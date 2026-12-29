const SAVE_EXAM = `
  mutation SaveExam($input: ApiSaveExamInput!) {
    saveExam(input: $input) {
      success
      message
      id
    }
  }
`

export default SAVE_EXAM;
