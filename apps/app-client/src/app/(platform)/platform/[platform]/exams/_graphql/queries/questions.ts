const QUESTIONS = `
  query Questions($input: ApiFindQuestionsInput!) {
    questions(input: $input) {
      success
      data {
        _id source type difficulty score text
        options { _id text }
        correctOption correctBoolean modelAnswer
        rubric { _id text score }
        explanation tags
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default QUESTIONS;
