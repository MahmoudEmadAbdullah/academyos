const EXAM_AI_GRADING_PLAN = `
  query ExamAiGradingPlan($exam: ID!) {
    examAiGradingPlan(exam: $exam) {
      success
      data { pending unique calls remaining overCap }
    }
  }
`

export default EXAM_AI_GRADING_PLAN;
