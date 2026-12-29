export enum AttendanceStatus {
  PRESENT = 'present',
  LATE = 'late',
  ABSENT = 'absent',
  EXCUSED = 'excused',
}

export enum AttendanceSource {
  QR = 'qr',
  ONLINE = 'online',
  MANUAL = 'manual',
  AUTO = 'auto',
  CARD = 'card',
}

export enum AttendanceRejection {
  INVALID = 'invalid',
  EXPIRED = 'expired',
  NOT_OPEN = 'not_open',
  CLOSED = 'closed',
  CANCELLED = 'cancelled',
  NOT_YOURS = 'not_yours',
  NOT_ONLINE = 'not_online',
  DISABLED = 'disabled',
}
