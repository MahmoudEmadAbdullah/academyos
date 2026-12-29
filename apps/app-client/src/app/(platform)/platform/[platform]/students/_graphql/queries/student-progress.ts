const STUDENT_PROGRESS = `
  query PlatformStudentProgress($student: ID!) {
    platformStudentProgress(student: $student) {
      success
      message
      courses {
        course
        title
        slug
        certificate
        completion { total completed ratio finished }
        lastActivityAt
      }
    }
  }
`

export default STUDENT_PROGRESS;
