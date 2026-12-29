const ADD_STUDENT = `
  mutation AddStudent($input: ApiAddStudentInput!) {
    addStudent(input: $input) { success message student }
  }
`

export default ADD_STUDENT;
