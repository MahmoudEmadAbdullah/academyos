const EXAM_GRADING_QUEUE = `
  query ExamGradingQueue($exam: ID!) {
    examGradingQueue(exam: $exam) {
      success
      data {
        source answers ungraded review
        question {
        _id source type difficulty score text
        options { _id text }
        correctOption correctBoolean modelAnswer
        rubric { _id text score }
        explanation tags
        }
      }
    }
  }
`

export default EXAM_GRADING_QUEUE;
