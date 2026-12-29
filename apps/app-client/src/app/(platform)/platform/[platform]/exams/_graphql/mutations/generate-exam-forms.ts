const GENERATE_EXAM_FORMS = `
  mutation GenerateExamForms($exam: ID!) {
    generateExamForms(exam: $exam) {
      success
      message
      forms
      overlap
      shortages { type difficulty bank count available }
    }
  }
`

export default GENERATE_EXAM_FORMS;
