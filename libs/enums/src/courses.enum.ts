export enum CourseStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
}

export enum CourseAccess {
  FREE = 'free',
  PAID = 'paid',
}

export enum LessonKind {
  VIDEO = 'video',
  FILE = 'file',
  TEXT = 'text',
}

export enum EntitlementScope {
  COURSE = 'course',
  COURSES = 'courses',
  ALL = 'all',
}

export enum EntitlementSource {
  GRANT = 'grant',
  PURCHASE = 'purchase',
  SUBSCRIPTION = 'subscription',
  TUITION = 'tuition',
}

export enum AccessReason {
  FREE = 'free',
  PREVIEW = 'preview',
  ENTITLED = 'entitled',
  NONE = 'none',
}

export enum CertificateLang {
  AR = 'ar',
  EN = 'en',
}

export enum CourseReviewStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  HIDDEN = 'hidden',
}

export enum ClassSessionMode {
  ONLINE = 'online',
  IN_PERSON = 'in_person',
}

export enum ClassSessionStatus {
  SCHEDULED = 'scheduled',
  CANCELLED = 'cancelled',
}

export enum ScheduleTemplateStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
}

export enum ScheduleBoardStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
}

export enum ScheduleBoardColorBy {
  INSTRUCTOR = 'instructor',
  COURSE = 'course',
}

export enum CourseCatalogPreset {
  NONE = 'none',
  SCHOOL = 'school',
  TOPICS = 'topics',
}

export enum CourseItemType {
  SECTION = 'section',
  LESSON = 'lesson',
}

export enum ScheduleItemKind {
  SESSION = 'session',
  EXAM = 'exam',
}
