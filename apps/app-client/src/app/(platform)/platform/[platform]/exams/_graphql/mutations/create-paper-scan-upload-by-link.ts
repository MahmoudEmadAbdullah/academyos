const CREATE_PAPER_SCAN_UPLOAD_BY_LINK = `
  mutation CreatePaperScanUploadByLink($input: ApiPaperScanLinkUploadInput!) {
    createPaperScanUploadByLink(input: $input) {
      success
      data { uploadUrl key expiresInSec }
    }
  }
`

export default CREATE_PAPER_SCAN_UPLOAD_BY_LINK;
