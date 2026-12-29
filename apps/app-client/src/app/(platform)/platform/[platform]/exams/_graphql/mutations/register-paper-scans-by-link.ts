const REGISTER_PAPER_SCANS_BY_LINK = `
  mutation RegisterPaperScansByLink($input: ApiPaperScanLinkRegisterInput!) {
    registerPaperScansByLink(input: $input) {
      success
      message
      data { _id status }
    }
  }
`

export default REGISTER_PAPER_SCANS_BY_LINK;
