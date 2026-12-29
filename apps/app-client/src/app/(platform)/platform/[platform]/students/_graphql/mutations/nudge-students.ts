const NUDGE_STUDENTS = `
  mutation NudgeStudents($input: ApiNudgeStudentsInput!) {
    nudgeStudents(input: $input) { success message sent noEmail recent }
  }
`

export default NUDGE_STUDENTS;
