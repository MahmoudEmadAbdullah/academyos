const DELETE_COURSE = `
  mutation DeleteCourse($course: ID!) {
    deleteCourse(course: $course) { success message course { _id } }
  }
`

export default DELETE_COURSE;
