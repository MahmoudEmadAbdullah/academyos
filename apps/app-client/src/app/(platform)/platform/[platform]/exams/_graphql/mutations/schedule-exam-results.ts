const SCHEDULE_EXAM_RESULTS = `
  mutation ScheduleExamResults($exam: ID!, $releaseAt: DateTime) {
    scheduleExamResults(exam: $exam, releaseAt: $releaseAt) {
      success
      message
      id
    }
  }
`

export default SCHEDULE_EXAM_RESULTS;
