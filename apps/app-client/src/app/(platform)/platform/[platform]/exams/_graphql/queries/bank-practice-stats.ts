const BANK_PRACTICE_STATS = `
  query BankPracticeStats($bank: ID!) {
    bankPracticeStats(bank: $bank) {
      success
      message
      remind
      stats {
        students activeStudents answers accuracy
        hardest { question text answers percent }
        weakTopics { tag answers percent }
      }
    }
  }
`

export default BANK_PRACTICE_STATS;
