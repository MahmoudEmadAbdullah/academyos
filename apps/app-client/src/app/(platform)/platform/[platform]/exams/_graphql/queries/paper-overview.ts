const PAPER_OVERVIEW = `
  query PaperOverview {
    paperOverview {
      success
      data {
        printed received graded average below marksToReview essaysToGrade unassigned
        exam { _id title status resultsReleasedAt createdAt counts { questions } }
      }
    }
  }
`

export default PAPER_OVERVIEW;
