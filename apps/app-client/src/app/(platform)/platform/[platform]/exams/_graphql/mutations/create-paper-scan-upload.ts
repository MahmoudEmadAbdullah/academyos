const CREATE_PAPER_SCAN_UPLOAD = `
  mutation CreatePaperScanUpload($input: ApiCreatePaperScanUploadInput!) {
    createPaperScanUpload(input: $input) {
      success
      data { uploadUrl key expiresInSec }
    }
  }
`

export default CREATE_PAPER_SCAN_UPLOAD;
