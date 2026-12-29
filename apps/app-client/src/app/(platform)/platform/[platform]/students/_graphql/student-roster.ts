export const STUDENT_ROSTER = `
  query StudentRoster($input: ApiStudentRosterInput) {
    studentRoster(input: $input) {
      success
      truncated
      withAttendance
      withFees
      currency
      courses { id title instructors { id name } }
      groups { id name }
      instructors { id name }
      students {
        id name email phone code status joinedAt note allCourses dueMinor
        guardian { name relation phone email consent optedOut }
        groups { id name }
        courses { id name }
        attendance { present late absent excused rate }
      }
    }
  }
`;

export const SAVE_STUDENT_NOTE = `
  mutation SaveStudentNote($input: ApiSaveStudentNoteInput!) {
    saveStudentNote(input: $input) { success note }
  }
`;
