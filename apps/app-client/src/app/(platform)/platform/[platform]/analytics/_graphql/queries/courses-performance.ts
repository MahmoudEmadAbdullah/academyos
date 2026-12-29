const COURSES_PERFORMANCE = `
  query CoursesPerformance($period: AnalyticsPeriod) {
    coursesPerformance(period: $period) {
      success
      message
      data {
        period
        courses {
          course { _id title slug status access }
          lessons
          viewers
          viewersNotEnrolled
          students
          started
          completed
          inProgress
          notStarted
        }
      }
    }
  }
`

export default COURSES_PERFORMANCE;
