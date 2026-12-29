const SET_COURSE_INSTRUCTORS = `
  mutation SetCourseInstructors($course: ID!, $instructors: [ID!]!) {
    setCourseInstructors(course: $course, instructors: $instructors) { success message course instructors }
  }
`

export default SET_COURSE_INSTRUCTORS;
