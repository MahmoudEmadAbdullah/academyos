export enum NotificationRecipientType {
  USER = 'user',
  ACCOUNT = 'account',
}

export enum NotificationUrgency {
  NORMAL = 'normal',
  HIGH = 'high',
}

export enum NotificationType {
  ORDER_NEEDS_REVIEW = 'order.needs_review',
  ORDER_PAID = 'order.paid',
  REVIEW_PENDING = 'review.pending',
  SHARING_ALERT = 'sharing.alert',
  ESSAYS_GRADED = 'essays.graded',
  SUBSCRIPTION_EXPIRING = 'subscription.expiring',
  WHATSAPP_BROKEN = 'whatsapp.broken',
  SUBSCRIPTION_RENEWED = 'subscription.renewed',
  SUBSCRIPTION_EXPIRED = 'subscription.expired',
  ASSISTANT_REPLY_READY = 'assistant.reply_ready',
  ACCOUNT_TOPUP_APPROVED = 'account.topup_approved',
  ACCOUNT_TOPUP_REJECTED = 'account.topup_rejected',
  ACCOUNT_PAYMENT_PAID = 'account.payment_paid',
  COMMUNITY_ANSWERED = 'community.answered',
  COMMUNITY_ACCEPTED = 'community.accepted',
  COMMUNITY_REJECTED = 'community.rejected',
  COMMUNITY_FOLLOWED = 'community.followed',
  AFFILIATE_REFERRAL = 'affiliate.referral_registered',
  AFFILIATE_COMMISSION = 'affiliate.commission_earned',
  AFFILIATE_PAYOUT_PAID = 'affiliate.payout_paid',
  AFFILIATE_PAYOUT_REJECTED = 'affiliate.payout_rejected',
  STUDENT_ORDER_PAID = 'student.order_paid',
  STUDENT_ORDER_REJECTED = 'student.order_rejected',
  STUDENT_CERTIFICATE = 'student.certificate',
  STUDENT_EXAM_RESULT = 'student.exam_result',
  STUDENT_SESSION_SOON = 'student.session_soon',
  STUDENT_SUBSCRIPTION_EXPIRING = 'student.subscription_expiring',
}
