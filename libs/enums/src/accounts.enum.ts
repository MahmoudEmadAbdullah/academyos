export enum PlatformAccountStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
}

export enum PlatformAccountSource {
  SELF = 'self',
  STAFF = 'staff',
}

export enum StudentCardScanError {
  INVALID = 'invalid',
  REPLACED = 'replaced',
}

export enum StudentCardAttendance {
  RECORDED = 'recorded',
  ALREADY = 'already',
  NONE = 'none',
  REJECTED = 'rejected',
  NOT_ALLOWED = 'not_allowed',
  SKIPPED = 'skipped',
  SUSPENDED = 'suspended',
}

export enum ProfileShareActionInput {
  ENABLE = 'enable',
  ROTATE = 'rotate',
  DISABLE = 'disable',
}
