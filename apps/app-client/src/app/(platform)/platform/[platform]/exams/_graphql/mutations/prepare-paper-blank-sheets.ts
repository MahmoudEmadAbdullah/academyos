const PREPARE_PAPER_BLANK_SHEETS = `
  mutation PreparePaperBlankSheets($input: ApiPreparePaperBlankSheetsInput!) {
    preparePaperBlankSheets(input: $input) {
      success
      message
      data {
        geometry {
          pageWidth pageHeight markerSize bubbleRadius bubbleRowHeight
          markers { x y }
          codeCells { x y w h }
          nameBox { x y w h }
          studentCode {
            area { x y w h }
            rows { question number x y choices { value label cx cy } }
            writeBoxes { x y w h }
          }
        }
        forms {
          form index version
          pages {
            bubbles { question number x y choices { value label cx cy } }
            boxes { question number lines x y w h }
          }
        }
        sheets { platformAccount copy generic name formIndex pages { label bits } }
      }
    }
  }
`

export default PREPARE_PAPER_BLANK_SHEETS;
