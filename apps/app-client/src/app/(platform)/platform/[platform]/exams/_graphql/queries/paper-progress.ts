const PAPER_PROGRESS = `
  query PaperProgress($exam: ID!) {
    paperProgress(exam: $exam) {
      success
      data {
        students printed received complete marksToReview essaysToGrade unassigned
        ai { configured suggested checked agreed }
        missing { platformAccount name }
        scans {
          _id mimetype sizeInBytes status problem createdAt processedAt
          pages { index status problem name sheetPage review copy }
        }
      }
    }
  }
`

export default PAPER_PROGRESS;
