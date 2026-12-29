const DELETE_QUESTIONS = `
  mutation DeleteQuestions($questions: [ID!]!) {
    deleteQuestions(questions: $questions) {
      success
      message
      id
    }
  }
`

export default DELETE_QUESTIONS;
