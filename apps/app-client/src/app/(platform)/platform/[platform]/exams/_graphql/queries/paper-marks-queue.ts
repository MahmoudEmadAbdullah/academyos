const PAPER_MARKS_QUEUE = `
  query PaperMarksQueue($input: ApiPaperMarksInput!) {
    paperMarksQueue(input: $input) {
      success
      data {
        attempt name number
        question {
          _id source type difficulty score text
          options { _id text }
          correctOption correctBoolean
        }
        answer { question option boolean mark cropUrl }
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default PAPER_MARKS_QUEUE;
