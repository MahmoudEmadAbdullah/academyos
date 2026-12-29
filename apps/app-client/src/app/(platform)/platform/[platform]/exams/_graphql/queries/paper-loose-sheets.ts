const PAPER_LOOSE_SHEETS = `
  query PaperLooseSheets($exam: ID!) {
    paperLooseSheets(exam: $exam) {
      success
      data { copy formIndex read pages nameCropUrl generic codeCropUrl codeRead codeIssue }
    }
  }
`

export default PAPER_LOOSE_SHEETS;
