const SET_EXAM_FORM = `
  mutation SetExamForm($input: ApiSetExamFormInput!) {
    setExamForm(input: $input) {
      success
      message
      id
    }
  }
`

export default SET_EXAM_FORM;
