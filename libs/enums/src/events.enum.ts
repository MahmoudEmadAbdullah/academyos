// Stored in daily counters: never rename existing values.
export enum BusinessEvents {
  PLATFORM_CREATED = 'platform_created',

  COURSE_CREATED = 'course_created',
  COURSE_PUBLISHED = 'course_published',
  COURSE_UNPUBLISHED = 'course_unpublished',
  LESSON_CREATED = 'lesson_created',

  STUDENT_REGISTERED = 'student_registered',

  ORDER_CREATED = 'order_created',
  PROOF_SUBMITTED = 'proof_submitted',
  ORDER_PAID = 'order_paid',
  ORDER_REJECTED = 'order_rejected',
  ORDER_REFUNDED = 'order_refunded',

  ENROLLMENT_GRANTED = 'enrollment_granted',
  GROUP_ACCESS_GRANTED = 'group_access_granted',

  LESSON_STARTED = 'lesson_started',
  LESSON_COMPLETED = 'lesson_completed',
  COURSE_COMPLETED = 'course_completed',
  CERTIFICATE_ISSUED = 'certificate_issued',

  EXAM_PUBLISHED = 'exam_published',
  EXAM_STARTED = 'exam_started',
  EXAM_SUBMITTED = 'exam_submitted',
  EXAM_GRADED = 'exam_graded',
  PRACTICE_COMPLETED = 'practice_completed',
  VISITOR_IDENTIFIED = 'visitor_identified',
}

export enum StorefrontEvents {
  SESSION_STARTED = 'session_started',
  PAGE_VIEWED = 'page_viewed',
  COURSE_VIEWED = 'course_viewed',
  LESSON_VIEWED = 'lesson_viewed',
  SIGNUP_STARTED = 'signup_started',
  CHECKOUT_STARTED = 'checkout_started',
  PAYMENT_METHOD_SELECTED = 'payment_method_selected',
  PREVIEW_PLAYED = 'preview_played',
  SEARCH_PERFORMED = 'search_performed',
  VIDEO_MILESTONE = 'video_milestone',
}

export enum EventRecordType {
  BUSINESS = 'business',
  OPERATION = 'operation',
  STOREFRONT = 'storefront',
}

export enum EventActorType {
  STUDENT = 'student',
  STAFF = 'staff',
  ADMIN = 'admin',
  VISITOR = 'visitor',
  SYSTEM = 'system',
}

export enum AnalyticsPeriod {
  LAST_7_DAYS = '7d',
  LAST_30_DAYS = '30d',
  LAST_90_DAYS = '90d',
  MONTH_TO_DATE = 'mtd',
  YEAR_TO_DATE = 'ytd',
}

export enum ApiActivityTab {
  TEAM = 'TEAM',
  STUDENTS = 'STUDENTS',
}
