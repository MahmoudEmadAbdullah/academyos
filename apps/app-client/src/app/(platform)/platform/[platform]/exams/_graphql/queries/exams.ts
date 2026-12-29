const EXAMS = `
  query Exams {
    exams {
      success
      data {
          _id title instructions status delivery kind lesson lessons assessment paperEssayLines paperAnswerScript paperAiReading audience course group
          blueprint { bank banks forms slots { type difficulty bank count } tags }
          opensAt closesAt durationMin shuffleQuestions shuffleOptions
          gradingMode resultPolicy reveal resultsReleasedAt
          voided { question policy }
          aiUsage { calls answers skipped estimatedTokens lastRunAt }
          counts { forms questions totalScore started submitted graded toReview }
          createdAt
      }
    }
  }
`

export default EXAMS;
