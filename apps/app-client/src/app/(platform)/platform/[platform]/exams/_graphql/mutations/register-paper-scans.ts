const REGISTER_PAPER_SCANS = `
  mutation RegisterPaperScans($input: ApiRegisterPaperScansInput!) {
    registerPaperScans(input: $input) {
      success
      message
      data { _id status }
    }
  }
`

export default REGISTER_PAPER_SCANS;
