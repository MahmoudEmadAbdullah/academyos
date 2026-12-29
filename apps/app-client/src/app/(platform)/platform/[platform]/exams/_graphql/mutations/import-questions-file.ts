const IMPORT_QUESTIONS_FILE = `
  mutation ImportQuestionsFile($input: ApiImportQuestionsFileInput!) {
    importQuestionsFile(input: $input) {
      success
      message
      data { total valid imported duplicates issues { row errors } }
    }
  }
`

export default IMPORT_QUESTIONS_FILE;
