const DELETE_EXAM_FORM = `
  mutation DeleteExamForm($exam: ID!, $index: Int!) {
    deleteExamForm(exam: $exam, index: $index) {
      success
      message
      id
    }
  }
`

export default DELETE_EXAM_FORM;
