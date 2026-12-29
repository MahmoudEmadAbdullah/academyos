import type { StudentAttendance } from './attendance-types';
import { resolveHost } from './host';
import { ATTENDANCE_PREVIEW } from './queries';
import { studentRequest } from './student-session';

export async function getAttendancePreview(code: string): Promise<StudentAttendance | null> {
  try {
    const data = await studentRequest<{ attendancePreview: { attendance: StudentAttendance } }>(ATTENDANCE_PREVIEW, {
      host: await resolveHost(),
      code,
    });
    return data.attendancePreview.attendance;
  } catch {
    return null;
  }
}
