const SAVE_PRACTICE_REMINDER = `
  mutation SavePracticeReminder($enabled: Boolean!) {
    savePracticeReminder(enabled: $enabled) {
      success
      message
      remind
    }
  }
`

export default SAVE_PRACTICE_REMINDER;
