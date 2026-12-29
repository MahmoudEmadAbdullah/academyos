const RUN_EXAM_AI_GRADING = `
  mutation RunExamAiGrading($exam: ID!) {
    runExamAiGrading(exam: $exam) {
      success
      message
      data { pending unique calls remaining overCap }
    }
  }
`

export default RUN_EXAM_AI_GRADING;
