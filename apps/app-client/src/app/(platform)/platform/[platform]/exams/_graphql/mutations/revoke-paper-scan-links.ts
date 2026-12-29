const REVOKE_PAPER_SCAN_LINKS = `
  mutation RevokePaperScanLinks($exam: ID!) {
    revokePaperScanLinks(exam: $exam) {
      success
      message
      id
    }
  }
`

export default REVOKE_PAPER_SCAN_LINKS;
