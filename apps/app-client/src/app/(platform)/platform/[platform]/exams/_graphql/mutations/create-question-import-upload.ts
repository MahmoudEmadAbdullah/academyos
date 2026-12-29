const CREATE_QUESTION_IMPORT_UPLOAD = `
  mutation CreateQuestionImportUpload($input: ApiCreateQuestionImportUploadInput!) {
    createQuestionImportUpload(input: $input) {
      success
      data { uploadUrl key expiresInSec }
    }
  }
`

export default CREATE_QUESTION_IMPORT_UPLOAD;
