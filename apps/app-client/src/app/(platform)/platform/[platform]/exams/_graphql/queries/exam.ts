const EXAM = `
  query Exam($exam: ID!) {
    exam(exam: $exam) {
      success
      data {
        exam {
          _id title instructions status delivery kind lesson lessons assessment paperEssayLines paperAnswerScript paperAiReading audience course group
          blueprint { bank banks forms slots { type difficulty bank count } tags }
          opensAt closesAt durationMin shuffleQuestions shuffleOptions
          gradingMode resultPolicy reveal resultsReleasedAt releaseAt resultsOpen resultsWithdrawals { at reason }
          voided { question policy }
          aiUsage { calls answers skipped estimatedTokens lastRunAt }
          counts { forms questions totalScore started submitted graded toReview }
          createdAt
        }
        forms {
          _id index totalScore
          questions {
        _id source type difficulty score text
        options { _id text }
        correctOption correctBoolean modelAnswer
        rubric { _id text score }
        explanation tags
          }
        }
      }
    }
  }
`

export default EXAM;
