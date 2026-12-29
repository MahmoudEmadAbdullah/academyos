export function attendanceSecret(): string {
  const value = process.env.ATTENDANCE_SECRET || process.env.JWT_SECRET;
  if (!value) throw new Error('ATTENDANCE_SECRET/JWT_SECRET is not configured');
  return value;
}
