const ADD_TEACHER = `
  mutation AddTeacher($input: ApiAddTeacherInput!) {
    addTeacher(input: $input) { success message code invitation { _id identifier expiresAt } }
  }
`

export default ADD_TEACHER;
