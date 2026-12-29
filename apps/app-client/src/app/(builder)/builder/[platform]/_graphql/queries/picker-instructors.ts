const PICKER_INSTRUCTORS = `
  query PickerInstructors {
    platformInstructors {
      success
      message
      instructors { _id name title photoUrl visible publishedCourses }
    }
  }
`

export default PICKER_INSTRUCTORS;
