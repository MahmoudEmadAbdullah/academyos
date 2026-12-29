const RETRY_PAPER_SCAN = `
  mutation RetryPaperScan($exam: ID!, $scan: ID!) {
    retryPaperScan(exam: $exam, scan: $scan) {
      success
      message
      id
    }
  }
`

export default RETRY_PAPER_SCAN;
