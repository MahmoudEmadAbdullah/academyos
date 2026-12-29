export enum GuardianMessageKind {
  EXAM_RESULT = 'exam_result',
  MONTHLY = 'monthly',
}

export enum GuardianChannel {
  WHATSAPP = 'whatsapp',
  EMAIL = 'email',
}

export enum GuardianMessageStatus {
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
  FAILED = 'failed',
  SKIPPED = 'skipped',
}

export enum GuardianConsentBy {
  STAFF = 'staff',
  STUDENT = 'student',
}

export enum GuardianRelation {
  FATHER = 'father',
  MOTHER = 'mother',
  BROTHER = 'brother',
  SISTER = 'sister',
  GRANDPARENT = 'grandparent',
  UNCLE = 'uncle',
  AUNT = 'aunt',
  OTHER = 'other',
}

export enum WhatsappConnectionStatus {
  CONNECTED = 'connected',
  BROKEN = 'broken',
}

export enum WhatsappTemplateStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum WhatsappErrorCode {
  SIGNUP_NOT_CONFIGURED = 'WHATSAPP_SIGNUP_NOT_CONFIGURED',
  KEY_NOT_CONFIGURED = 'WHATSAPP_KEY_NOT_CONFIGURED',
  ALREADY_CONNECTED = 'WHATSAPP_ALREADY_CONNECTED',
  NUMBER_TAKEN = 'WHATSAPP_NUMBER_TAKEN',
  NUMBER_NOT_GRANTED = 'WHATSAPP_NUMBER_NOT_GRANTED',
  SIGNUP_FAILED = 'WHATSAPP_SIGNUP_FAILED',
  NOT_CONNECTED = 'WHATSAPP_NOT_CONNECTED',
}

export enum GuardianLinkStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  REVOKED = 'revoked',
}

export enum GuardianLinkSource {
  MANAGEMENT = 'management',
  REQUEST = 'request',
}

export enum GuardianReportEmail {
  PENDING = 'pending',
  SENT = 'sent',
  MUTED = 'muted',
}
