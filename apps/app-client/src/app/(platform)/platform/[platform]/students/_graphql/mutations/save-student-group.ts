const SAVE_STUDENT_GROUP = `
  mutation SaveStudentGroup($input: ApiSaveStudentGroupInput!) {
    saveStudentGroup(input: $input) { success message }
  }
`

export default SAVE_STUDENT_GROUP;
