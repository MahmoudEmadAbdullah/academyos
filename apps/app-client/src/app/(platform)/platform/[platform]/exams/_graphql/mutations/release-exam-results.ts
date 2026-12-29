const RELEASE_EXAM_RESULTS = `
  mutation ReleaseExamResults($exam: ID!) {
    releaseExamResults(exam: $exam) {
      success
      message
      id
    }
  }
`

export default RELEASE_EXAM_RESULTS;
