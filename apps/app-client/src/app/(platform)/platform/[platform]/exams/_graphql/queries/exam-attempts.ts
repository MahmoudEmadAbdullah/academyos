const EXAM_ATTEMPTS = `
  query ExamAttempts($input: ApiFindExamAttemptsInput!) {
    examAttempts(input: $input) {
      success
      data { _id platformAccount name formIndex status score maxScore startedAt submittedAt blurCount toReview }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default EXAM_ATTEMPTS;
