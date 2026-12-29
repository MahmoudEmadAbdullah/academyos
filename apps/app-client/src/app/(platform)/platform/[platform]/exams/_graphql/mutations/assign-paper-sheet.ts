const ASSIGN_PAPER_SHEET = `
  mutation AssignPaperSheet($input: ApiAssignPaperSheetInput!) {
    assignPaperSheet(input: $input) {
      success
      message
      id
    }
  }
`

export default ASSIGN_PAPER_SHEET;
