const SESSION_FIELDS = `_id title startsAt durationMin mode place status cancelReason course { _id name extra } group { _id name extra } instructor { _id name }`;

export const SESSION_ATTENDANCE = `
  query SessionAttendance($session: ID!) {
    sessionAttendance(session: $session) {
      opened
      closed
      session { ${SESSION_FIELDS} }
      counts { present late absent excused unmarked }
      tuitionCurrency
      rows { student name phone studentCode status state lateMinutes checkedInAt source edited expected tuition { state dueMinor months } }
    }
  }
`;

export const ATTENDANCE_CODE = `
  query AttendanceCode($session: ID!) {
    attendanceCode(session: $session) { url svg expiresAt refreshSec }
  }
`;

export const SET_ATTENDANCE = `
  mutation SetAttendance($session: ID!, $students: [ID!]!, $status: ApiAttendanceStatus!, $reason: String) {
    setAttendance(session: $session, students: $students, status: $status, reason: $reason) { success message count }
  }
`;

export const ATTENDANCE_OVERVIEW = `
  query AttendanceOverview($from: DateTime!, $to: DateTime!) {
    attendanceOverview(from: $from, to: $to) {
      rows { present late absent excused closed session { ${SESSION_FIELDS} } }
    }
  }
`;

const DESK_ROW = `phase attendance present late absent excused hasRoster session { ${SESSION_FIELDS} }`;

export const ATTENDANCE_DESK = `
  query AttendanceDesk($day: String) {
    attendanceDesk(day: $day) { day enabled sessions { ${DESK_ROW} } missing { ${DESK_ROW} } }
  }
`;

export const ATTENDANCE_SHEET = `
  query AttendanceSheet($input: ApiAttendanceSheetInput!) {
    attendanceSheet(input: $input) {
      truncated
      sessions { _id title startsAt durationMin course courseTitle group groupName instructorName closed }
      students { id name code groups guardianName present late absent excused unmarked rate cells { session state lateMinutes } }
    }
  }
`;
