import { NotificationType, NotificationUrgency, PlatformAction } from '@academyos/enums';

export type NotificationAudience = 'team' | 'owner' | 'student' | 'account' | 'self';

export interface NotificationTypeDefinition {
  audience: NotificationAudience;
  requiredAction: PlatformAction | null;
  urgency: NotificationUrgency;
}

export const NOTIFICATION_TYPES: Record<NotificationType, NotificationTypeDefinition> = {
  [NotificationType.ORDER_NEEDS_REVIEW]: { audience: 'team', requiredAction: PlatformAction.PLATFORM_PAYMENTS_REVIEW, urgency: NotificationUrgency.HIGH },
  [NotificationType.ORDER_PAID]: { audience: 'team', requiredAction: PlatformAction.PLATFORM_PAYMENTS_READ, urgency: NotificationUrgency.NORMAL },
  [NotificationType.REVIEW_PENDING]: { audience: 'team', requiredAction: PlatformAction.PLATFORM_REVIEWS_MODERATE, urgency: NotificationUrgency.NORMAL },
  [NotificationType.SHARING_ALERT]: { audience: 'team', requiredAction: PlatformAction.PLATFORM_STUDENTS_READ, urgency: NotificationUrgency.NORMAL },
  [NotificationType.ESSAYS_GRADED]: { audience: 'team', requiredAction: PlatformAction.PLATFORM_EXAMS_GRADE, urgency: NotificationUrgency.NORMAL },
  [NotificationType.SUBSCRIPTION_EXPIRING]: { audience: 'owner', requiredAction: null, urgency: NotificationUrgency.HIGH },
  [NotificationType.WHATSAPP_BROKEN]: { audience: 'owner', requiredAction: null, urgency: NotificationUrgency.HIGH },
  [NotificationType.SUBSCRIPTION_RENEWED]: { audience: 'owner', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.SUBSCRIPTION_EXPIRED]: { audience: 'owner', requiredAction: null, urgency: NotificationUrgency.HIGH },
  [NotificationType.ASSISTANT_REPLY_READY]: { audience: 'self', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.ACCOUNT_TOPUP_APPROVED]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.ACCOUNT_TOPUP_REJECTED]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.HIGH },
  [NotificationType.ACCOUNT_PAYMENT_PAID]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.COMMUNITY_ANSWERED]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.COMMUNITY_ACCEPTED]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.COMMUNITY_REJECTED]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.COMMUNITY_FOLLOWED]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.AFFILIATE_REFERRAL]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.AFFILIATE_COMMISSION]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.AFFILIATE_PAYOUT_PAID]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.AFFILIATE_PAYOUT_REJECTED]: { audience: 'account', requiredAction: null, urgency: NotificationUrgency.HIGH },
  [NotificationType.STUDENT_ORDER_PAID]: { audience: 'student', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.STUDENT_ORDER_REJECTED]: { audience: 'student', requiredAction: null, urgency: NotificationUrgency.HIGH },
  [NotificationType.STUDENT_CERTIFICATE]: { audience: 'student', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.STUDENT_EXAM_RESULT]: { audience: 'student', requiredAction: null, urgency: NotificationUrgency.NORMAL },
  [NotificationType.STUDENT_SESSION_SOON]: { audience: 'student', requiredAction: null, urgency: NotificationUrgency.HIGH },
  [NotificationType.STUDENT_SUBSCRIPTION_EXPIRING]: { audience: 'student', requiredAction: null, urgency: NotificationUrgency.NORMAL },
};

export const NOTIFICATION_RECIPIENTS_MAX = 500;

export const NOTIFICATION_GROUP_TYPES: ReadonlySet<NotificationType> = new Set([
  NotificationType.ORDER_PAID,
  NotificationType.REVIEW_PENDING,
  NotificationType.SHARING_ALERT,
  NotificationType.COMMUNITY_ANSWERED,
  NotificationType.COMMUNITY_FOLLOWED,
  NotificationType.AFFILIATE_REFERRAL,
  NotificationType.AFFILIATE_COMMISSION,
]);
export const NOTIFICATION_GROUP_WINDOW_MS = 60 * 60 * 1000;

export const NOTIFICATION_TTL_DAYS = 90;

export const NOTIFICATIONS_PAGE_SIZE = 20;
export const NOTIFICATIONS_MARK_MAX = 100;

export const NOTIFICATION_LINK_PATTERN = /^\/(?!\/)[A-Za-z0-9/_\-?=&.%]*$/;

export const NOTIFICATIONS_STUDENT_STREAM_PATH = 'student-stream';
export const STREAM_PING_MS = 25_000;
export const STREAM_SESSION_CHECK_MS = 60_000;
export const STREAM_MAX_PER_USER = 5;
export const STREAM_STALL_MS = 10_000;
