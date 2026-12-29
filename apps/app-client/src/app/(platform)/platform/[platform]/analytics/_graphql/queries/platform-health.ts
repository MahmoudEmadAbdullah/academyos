const PLATFORM_HEALTH = `
  query PlatformHealth {
    platformHealth {
      success
      message
      data {
        stage
        metrics { coursesPublished studentsTotal enrollments30 enrollmentsPrev30 }
      }
    }
  }
`

export default PLATFORM_HEALTH;
