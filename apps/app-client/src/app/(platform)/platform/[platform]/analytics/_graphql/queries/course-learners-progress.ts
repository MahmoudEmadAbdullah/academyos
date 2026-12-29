const COURSE_LEARNERS_PROGRESS = `
  query CourseLearnersProgress($input: ApiCourseLearnersProgressInput!) {
    courseLearnersProgress(input: $input) {
      success
      message
      data {
        course { _id title slug status access }
        lessons { _id title kind started completed averagePercent }
        learners {
          platformAccount
          name
          completedLessons
          lastActivityAt
          cells { lesson percent completed }
        }
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default COURSE_LEARNERS_PROGRESS;
