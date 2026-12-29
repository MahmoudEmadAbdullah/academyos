const EXAM_ATTEMPT = `
  query ExamAttempt($exam: ID!, $attempt: ID!) {
    examAttempt(exam: $exam, attempt: $attempt) {
      success
      data {
        attempt { _id platformAccount name formIndex status score maxScore startedAt submittedAt blurCount toReview }
        questions {
        _id source type difficulty score text
        options { _id text }
        correctOption correctBoolean modelAnswer
        rubric { _id text score }
        explanation tags
        }
        answers { question option boolean text score aiScore source needsReview reason confidence rubric { point state } mark cropUrl }
      }
    }
  }
`

export default EXAM_ATTEMPT;
