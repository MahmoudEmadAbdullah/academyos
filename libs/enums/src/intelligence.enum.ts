export enum PlatformStage {
  SETUP = 'setup',
  STALLED = 'stalled',
  READY = 'ready',
  FIRST_STUDENTS = 'first_students',
  ACTIVE = 'active',
  STABLE = 'stable',
  DECLINING = 'declining',
  DORMANT = 'dormant',
}

export enum InsightSource {
  WEEKLY = 'weekly',
  ASSISTANT = 'assistant',
}

export enum InsightSeverity {
  GOOD = 'good',
  INFO = 'info',
  WARNING = 'warning',
}
