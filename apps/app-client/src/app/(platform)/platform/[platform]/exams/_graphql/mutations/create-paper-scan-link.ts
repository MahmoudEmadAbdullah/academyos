const CREATE_PAPER_SCAN_LINK = `
  mutation CreatePaperScanLink($exam: ID!) {
    createPaperScanLink(exam: $exam) {
      success
      data { token expiresAt }
    }
  }
`

export default CREATE_PAPER_SCAN_LINK;
