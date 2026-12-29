const QUESTION_IMPORT_TEMPLATE = `
  query QuestionImportTemplate {
    questionImportTemplate {
      success
      data { filename mimetype content }
    }
  }
`

export default QUESTION_IMPORT_TEMPLATE;
