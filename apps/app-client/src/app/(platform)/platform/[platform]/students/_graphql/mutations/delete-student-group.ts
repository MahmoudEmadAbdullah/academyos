const DELETE_STUDENT_GROUP = `
  mutation DeleteStudentGroup($group: ID!) {
    deleteStudentGroup(group: $group) { success message }
  }
`

export default DELETE_STUDENT_GROUP;
