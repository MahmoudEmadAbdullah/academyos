const EXAM_STATS = `
  query ExamStats($exam: ID!) {
    examStats(exam: $exam) {
      success
      data {
        graded pending average highest lowest distribution
        forms { index attempts average smallSample }
        questions { source text type difficulty score graded successRate voided wrong commonMistake { text boolean count } }
        tags { tag questions graded successRate }
        followUp { platformAccount name ratio previous reasons }
      }
    }
  }
`

export default EXAM_STATS;
