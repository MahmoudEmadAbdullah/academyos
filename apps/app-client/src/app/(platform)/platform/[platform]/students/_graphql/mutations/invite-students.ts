const INVITE_STUDENTS = `
  mutation InviteStudents($input: ApiInviteStudentsInput!) {
    inviteStudents(input: $input) { success message invited added pending invalid }
  }
`

export default INVITE_STUDENTS;
