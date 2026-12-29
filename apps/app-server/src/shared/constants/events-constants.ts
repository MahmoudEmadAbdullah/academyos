import { BusinessEvents, EventRecordType, StorefrontEvents } from '@academyos/enums';

export const STOREFRONT_EVENTS: ReadonlySet<string> = new Set<string>(Object.values(StorefrontEvents));

export const SESSION_UNIQUE_EVENTS: ReadonlySet<string> = new Set<string>([
  StorefrontEvents.COURSE_VIEWED,
  StorefrontEvents.SIGNUP_STARTED,
  StorefrontEvents.CHECKOUT_STARTED,
  StorefrontEvents.PREVIEW_PLAYED,
  StorefrontEvents.PAYMENT_METHOD_SELECTED,
]);

export const VIDEO_MILESTONES: ReadonlySet<number> = new Set([25, 50, 75]);

export const TRACK_BATCH_MAX = 20;

export const TRACK_RATE_PER_MINUTE = 120;

export const TRACK_ENTITY_KINDS: ReadonlySet<string> = new Set(['course', 'lesson', 'offer', 'payment_method']);

export const COUNTED_EVENTS: ReadonlySet<string> = new Set<string>([
  BusinessEvents.COURSE_CREATED,
  BusinessEvents.COURSE_PUBLISHED,
  BusinessEvents.LESSON_CREATED,
  BusinessEvents.STUDENT_REGISTERED,
  BusinessEvents.ORDER_CREATED,
  BusinessEvents.ORDER_PAID,
  BusinessEvents.ORDER_REJECTED,
  BusinessEvents.ORDER_REFUNDED,
  BusinessEvents.ENROLLMENT_GRANTED,
  BusinessEvents.LESSON_STARTED,
  BusinessEvents.LESSON_COMPLETED,
  BusinessEvents.COURSE_COMPLETED,
  BusinessEvents.CERTIFICATE_ISSUED,
  BusinessEvents.EXAM_PUBLISHED,
  BusinessEvents.EXAM_STARTED,
  BusinessEvents.EXAM_SUBMITTED,
  BusinessEvents.PRACTICE_COMPLETED,
  StorefrontEvents.SESSION_STARTED,
  StorefrontEvents.PAGE_VIEWED,
  StorefrontEvents.COURSE_VIEWED,
  StorefrontEvents.SIGNUP_STARTED,
  StorefrontEvents.CHECKOUT_STARTED,
  StorefrontEvents.PREVIEW_PLAYED,
]);

const DAY_MS = 24 * 60 * 60 * 1000;

export const EVENT_RETENTION_MS: Record<EventRecordType, number | null> = {
  [EventRecordType.BUSINESS]: null,
  [EventRecordType.OPERATION]: 730 * DAY_MS,
  [EventRecordType.STOREFRONT]: 730 * DAY_MS,
};

export const EVENTS_TIMEZONE = 'Africa/Cairo';

export const UNRECORDED_OPERATIONS: ReadonlySet<string> = new Set<string>([
  'recordLessonProgress',
  'trackEvents',
  'markNotificationsRead',
  'markAccountNotificationsRead',
  'markStudentNotificationsRead',
]);
