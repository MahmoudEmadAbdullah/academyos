const PICKER_COURSES = `
  query PickerCourses($input: ApiFindCoursesInput) {
    platformCourses(input: $input) {
      success
      message
      data { _id title slug status access stats { lessons } }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default PICKER_COURSES;
