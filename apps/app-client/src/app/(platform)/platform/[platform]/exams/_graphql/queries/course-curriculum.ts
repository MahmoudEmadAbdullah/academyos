const COURSE_CURRICULUM = `
  query AssessmentCurriculum($course: ID!) {
    assessmentCurriculum(course: $course) {
      sections { _id parent title position }
      lessons { _id section title position }
    }
  }
`

export default COURSE_CURRICULUM;
