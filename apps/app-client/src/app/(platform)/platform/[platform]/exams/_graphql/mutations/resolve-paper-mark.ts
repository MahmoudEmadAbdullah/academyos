const RESOLVE_PAPER_MARK = `
  mutation ResolvePaperMark($input: ApiResolvePaperMarkInput!) {
    resolvePaperMark(input: $input) {
      success
      message
      id
    }
  }
`

export default RESOLVE_PAPER_MARK;
