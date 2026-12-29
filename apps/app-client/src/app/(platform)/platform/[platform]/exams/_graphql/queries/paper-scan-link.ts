const PAPER_SCAN_LINK = `
  query PaperScanLink($token: String!) {
    paperScanLink(token: $token) {
      success
      data { examTitle expiresAt }
    }
  }
`

export default PAPER_SCAN_LINK;
