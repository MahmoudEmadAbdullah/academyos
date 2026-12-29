const PREPARE_PAPER_SHEETS = `
  mutation PreparePaperSheets($input: ApiPreparePaperSheetsInput!) {
    preparePaperSheets(input: $input) {
      success
      message
      data {
        geometry {
          pageWidth pageHeight markerSize bubbleRadius bubbleRowHeight
          markers { x y }
          codeCells { x y w h }
          nameBox { x y w h }
        }
        forms {
          form index version
          pages {
            bubbles { question number x y choices { value label cx cy } }
            boxes { question number lines x y w h }
          }
        }
        sheets { platformAccount copy name formIndex pages { label bits } }
      }
    }
  }
`

export default PREPARE_PAPER_SHEETS;
