export enum TuitionKind {
  MONTHLY = 'monthly',
  SESSION = 'session',
  ONCE = 'once',
}

export enum StudentSubscriptionBilling {
  GROUP = 'group',
  ONCE = 'once',
  FOREVER = 'forever',
  MONTHLY = 'monthly',
  FREE = 'free',
}

export enum StudentSubscriptionState {
  ACTIVE = 'active',
  GRACE = 'grace',
  OVERDUE = 'overdue',
  FROZEN = 'frozen',
  ENDED = 'ended',
  CANCELLED = 'cancelled',
  SCHEDULED = 'scheduled',
}

export enum TuitionSessionAccess {
  CLEAR = 'clear',
  MEMBER = 'member',
  NONE = 'none',
}

export enum TuitionMethod {
  CASH = 'cash',
}

export enum TuitionCashCloseStatus {
  SUBMITTED = 'submitted',
  CONFIRMED = 'confirmed',
  REOPENED = 'reopened',
}

export enum TuitionFlagState {
  UNPAID = 'unpaid',
  PARTIAL = 'partial',
  DECISION = 'decision',
}

export enum TuitionReminderChannel {
  EMAIL = 'email',
  WHATSAPP = 'whatsapp',
}
