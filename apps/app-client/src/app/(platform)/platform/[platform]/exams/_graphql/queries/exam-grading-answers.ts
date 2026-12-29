const EXAM_GRADING_ANSWERS = `
  query ExamGradingAnswers($input: ApiGradingAnswersInput!) {
    examGradingAnswers(input: $input) {
      success
      question {
        _id source type difficulty score text
        options { _id text }
        correctOption correctBoolean modelAnswer
        rubric { _id text score }
        explanation tags
      }
      data { attempt name answer { question option boolean text score aiScore source needsReview reason confidence rubric { point state } mark cropUrl } }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default EXAM_GRADING_ANSWERS;
