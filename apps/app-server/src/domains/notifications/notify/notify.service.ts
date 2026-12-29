import { Injectable, Logger } from '@nestjs/common';
import { NOTIFICATION_RECIPIENTS_MAX } from 'src/shared/constants';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import type { NotificationParams } from '../inbox/notification-catalog';
import type { NotificationMessage } from '../dispatch/notification.message';
import { AFFILIATE_PATH, COMMUNITY_PATH, ORDER_PAGE_PATH } from '@academyos/constants';
import { NotificationType } from '@academyos/enums';

type Id = { toString(): string } | string;

export interface NotifyOrderSource {
  _id: Id;
  platform: Id;
  code: string;
  platformAccount?: Id;
  snapshot: { title?: string | null; course?: Id | null; courses?: Id[] | null };
}

const orderCourses = (order: NotifyOrderSource): string[] =>
  [...(order.snapshot.courses ?? []), ...(order.snapshot.course ? [order.snapshot.course] : [])].map(String);

@Injectable()
export class NotifyService {
  private readonly logger = new Logger(NotifyService.name);

  constructor(private readonly rabbitMqService: RabbitMqService) {}

  orderNeedsReview(order: NotifyOrderSource, proof: Id): void {
    this.send(NotificationType.ORDER_NEEDS_REVIEW, order.platform, `order-review:${String(proof)}`, {
      params: { code: order.code, title: order.snapshot.title ?? '' },
      link: '/payments/review',
      courses: orderCourses(order),
    });
  }

  orderPaid(order: NotifyOrderSource, by?: Id | null): void {
    this.send(NotificationType.ORDER_PAID, order.platform, `order-paid:${String(order._id)}`, {
      params: { code: order.code, title: order.snapshot.title ?? '' },
      link: '/payments',
      actor: by ? String(by) : null,
      courses: orderCourses(order),
    });
  }

  reviewPending(review: { _id: Id; platform: Id; course?: Id | null; updatedAt?: Date | null }, course: string, rating: number): void {
    const at = review.updatedAt ? review.updatedAt.getTime() : Date.now();
    this.send(NotificationType.REVIEW_PENDING, review.platform, `review-pending:${String(review._id)}:${at}`, {
      params: { course, rating },
      link: '/courses/reviews',
      courses: review.course ? [String(review.course)] : [],
    });
  }

  sharingAlert(platform: Id, platformAccount: Id, day: string): void {
    this.send(NotificationType.SHARING_ALERT, platform, `sharing:${String(platformAccount)}:${day}`, {
      params: {},
      link: '/students/sharing',
    });
  }

  essaysGraded(platform: Id, exam: { _id: Id; title: string; course?: Id | null }, count: number, day: string): void {
    this.send(NotificationType.ESSAYS_GRADED, platform, `essays-graded:${String(exam._id)}:${day}`, {
      params: { exam: exam.title, count },
      link: `/exams/${String(exam._id)}`,
      courses: exam.course ? [String(exam.course)] : [],
    });
  }

  subscriptionExpiring(platform: Id, endsAt: Date, daysLeft: number, trial: boolean): void {
    this.send(NotificationType.SUBSCRIPTION_EXPIRING, platform, `subscription-expiring:${String(platform)}:${endsAt.getTime()}:${daysLeft}`, {
      params: { daysLeft, trial },
      link: '/billing',
    });
  }

  whatsappBroken(platform: Id, phone: string, at: Date): void {
    this.send(NotificationType.WHATSAPP_BROKEN, platform, `whatsapp-broken:${String(platform)}:${at.getTime()}`, {
      params: { phone },
      link: '/apps/whatsapp',
    });
  }

  subscriptionRenewed(platform: Id, endsAt: Date, amountMinor: number): void {
    this.send(NotificationType.SUBSCRIPTION_RENEWED, platform, `subscription-renewed:${String(platform)}:${endsAt.getTime()}`, {
      params: { amountMinor },
      link: '/billing',
    });
  }

  subscriptionExpired(platform: Id, endsAt: Date, trial: boolean, insufficient: boolean): void {
    this.send(NotificationType.SUBSCRIPTION_EXPIRED, platform, `subscription-expired:${String(platform)}:${endsAt.getTime()}`, {
      params: { trial, insufficient },
      link: '/billing',
    });
  }

  assistantReplyReady(platform: Id, user: Id, run: { runId: string; conversation: string; title: string; needsConfirm: boolean }): void {
    this.send(NotificationType.ASSISTANT_REPLY_READY, platform, `assistant-reply:${run.runId}`, {
      params: { title: run.title, needsConfirm: run.needsConfirm },
      link: `/?atlas=${encodeURIComponent(run.conversation)}`,
      recipients: [String(user)],
    });
  }

  accountTopUpReviewed(
    user: Id,
    request: { _id: Id; amountMinor: number },
    result: { approved: true; subscribed: boolean } | { approved: false; reason: string },
  ): void {
    this.send(
      result.approved ? NotificationType.ACCOUNT_TOPUP_APPROVED : NotificationType.ACCOUNT_TOPUP_REJECTED,
      null,
      `account-topup:${String(request._id)}`,
      {
        params: result.approved ? { amountMinor: request.amountMinor, subscribed: result.subscribed } : { amountMinor: request.amountMinor, reason: result.reason },
        link: '/wallet',
        recipients: [String(user)],
      },
    );
  }

  accountPaymentPaid(
    user: Id,
    payment: { _id: Id; amountMinor: number; totalMinor: number; returnPath?: string | null },
    result: { subscribed: boolean; issue: string | null },
    plan: { ar: string; en: string; period: string; platform: string | null; until: Date | null } | null = null,
    pack: { ar: string; en: string; amount: number; platform: string | null; added: boolean } | null = null,
  ): void {
    this.send(NotificationType.ACCOUNT_PAYMENT_PAID, null, `account-payment:${String(payment._id)}`, {
      params: {
        amountMinor: payment.amountMinor,
        paidMinor: payment.totalMinor,
        subscribed: result.subscribed,
        issue: result.issue ?? '',
        ...(plan
          ? { plan: plan.ar, planEn: plan.en, period: plan.period, platform: plan.platform ?? '', until: plan.until?.toISOString() ?? '' }
          : {}),
        ...(pack ? { pack: pack.ar, packEn: pack.en, credits: pack.amount, platform: pack.platform ?? '', packAdded: pack.added } : {}),
      },
      link: `${payment.returnPath ?? '/wallet'}?payment=${String(payment._id)}`,
      recipients: [String(user)],
    });
  }

  communityAnswered(post: { _id: Id; title: string }, answer: Id, users: Id[]): void {
    if (!users.length) return;
    this.sendMany(NotificationType.COMMUNITY_ANSWERED, null, `community-answered:${String(answer)}`, users, {
      params: { title: post.title },
      link: `${COMMUNITY_PATH}/${String(post._id)}`,
    });
  }

  communityAccepted(post: { _id: Id; title: string }, answer: Id, user: Id): void {
    this.send(NotificationType.COMMUNITY_ACCEPTED, null, `community-accepted:${String(answer)}`, {
      params: { title: post.title },
      link: `${COMMUNITY_PATH}/${String(post._id)}`,
      recipients: [String(user)],
    });
  }

  communityRejected(input: { type: string; id: Id; post: Id; title: string; reasonCode: string; at: Date }, user: Id): void {
    this.send(NotificationType.COMMUNITY_REJECTED, null, `community-rejected:${input.type}:${String(input.id)}:${input.at.getTime()}`, {
      params: { kind: input.type, title: input.title, reason: input.reasonCode },
      link: `${COMMUNITY_PATH}/mine`,
      recipients: [String(user)],
    });
  }

  communityFollowed(follower: Id, name: string, following: Id, user: Id): void {
    this.send(NotificationType.COMMUNITY_FOLLOWED, null, `community-followed:${String(follower)}:${String(following)}`, {
      params: { name },
      link: `${COMMUNITY_PATH}/members/${String(follower)}`,
      recipients: [String(user)],
    });
  }

  communityProfileRejected(member: Id, reasonCode: string, user: Id, at: Date): void {
    this.send(NotificationType.COMMUNITY_REJECTED, null, `community-profile-rejected:${String(member)}:${at.getTime()}`, {
      params: { kind: 'profile', title: '', reason: reasonCode },
      link: `${COMMUNITY_PATH}/members/${String(member)}`,
      recipients: [String(user)],
    });
  }

  affiliateReferral(referral: Id, user: Id): void {
    this.send(NotificationType.AFFILIATE_REFERRAL, null, `affiliate-referral:${String(referral)}`, {
      params: {},
      link: AFFILIATE_PATH,
      recipients: [String(user)],
    });
  }

  affiliateCommission(commission: Id, amountMinor: number, holdDays: number, user: Id): void {
    this.send(NotificationType.AFFILIATE_COMMISSION, null, `affiliate-commission:${String(commission)}`, {
      params: { amountMinor, holdDays },
      link: AFFILIATE_PATH,
      recipients: [String(user)],
    });
  }

  affiliatePayoutPaid(payout: Id, amountMinor: number, reference: string | null, user: Id): void {
    this.send(NotificationType.AFFILIATE_PAYOUT_PAID, null, `affiliate-payout-paid:${String(payout)}`, {
      params: { amountMinor, reference: reference ?? '' },
      link: AFFILIATE_PATH,
      recipients: [String(user)],
    });
  }

  affiliatePayoutRejected(payout: Id, amountMinor: number, reason: string, user: Id): void {
    this.send(NotificationType.AFFILIATE_PAYOUT_REJECTED, null, `affiliate-payout-rejected:${String(payout)}`, {
      params: { amountMinor, reason },
      link: AFFILIATE_PATH,
      recipients: [String(user)],
    });
  }

  studentOrderPaid(order: NotifyOrderSource & { platformAccount: Id }): void {
    this.send(NotificationType.STUDENT_ORDER_PAID, order.platform, `student-order-paid:${String(order._id)}`, {
      params: { code: order.code, title: order.snapshot.title ?? '' },
      link: `${ORDER_PAGE_PATH}/${encodeURIComponent(order.code)}`,
      recipients: [String(order.platformAccount)],
    });
  }

  studentOrderRejected(order: NotifyOrderSource & { platformAccount: Id }, reason: string, at: Date): void {
    this.send(NotificationType.STUDENT_ORDER_REJECTED, order.platform, `student-order-rejected:${String(order._id)}:${at.getTime()}`, {
      params: { code: order.code, reason },
      link: `${ORDER_PAGE_PATH}/${encodeURIComponent(order.code)}`,
      recipients: [String(order.platformAccount)],
    });
  }

  studentCertificate(platform: Id, platformAccount: Id, certificate: { _id: Id; code: string }, course: string): void {
    this.send(NotificationType.STUDENT_CERTIFICATE, platform, `student-certificate:${String(certificate._id)}`, {
      params: { course },
      link: `/certificates/${encodeURIComponent(certificate.code)}`,
      recipients: [String(platformAccount)],
    });
  }

  studentExamResult(platform: Id, exam: { _id: Id; title: string }, platformAccounts: Id[]): void {
    this.sendMany(NotificationType.STUDENT_EXAM_RESULT, platform, `student-exam-result:${String(exam._id)}`, platformAccounts, {
      params: { exam: exam.title },
      link: `/account/exams/${String(exam._id)}`,
    });
  }

  studentSessionSoon(platform: Id, session: { _id: Id; title: string }, platformAccounts: Id[]): void {
    this.sendMany(NotificationType.STUDENT_SESSION_SOON, platform, `student-session-soon:${String(session._id)}`, platformAccounts, {
      params: { title: session.title },
      link: '/account/schedule',
    });
  }

  studentSubscriptionExpiring(platform: Id, platformAccount: Id, entitlement: Id, title: string, days: number): void {
    this.sendMany(NotificationType.STUDENT_SUBSCRIPTION_EXPIRING, platform, `student-subscription-expiring:${String(entitlement)}:${days}`, [platformAccount], {
      params: { title, days },
      link: '/account',
    });
  }

  private sendMany(type: NotificationType, platform: Id | null, dedupeKey: string, recipients: Id[], input: { params: NotificationParams; link: string | null }) {
    const ids = recipients.map(String);
    for (let index = 0; index < ids.length; index += NOTIFICATION_RECIPIENTS_MAX) {
      this.send(type, platform, dedupeKey, { ...input, recipients: ids.slice(index, index + NOTIFICATION_RECIPIENTS_MAX) });
    }
  }

  private send(
    type: NotificationType,
    platform: Id | null,
    dedupeKey: string,
    input: { params: NotificationParams; link: string | null; actor?: string | null; recipients?: string[]; courses?: string[] },
  ): void {
    const message: NotificationMessage = {
      type,
      platform: platform === null ? null : String(platform),
      params: input.params,
      link: input.link,
      dedupeKey,
      actor: input.actor ?? null,
      ...(input.recipients ? { recipients: input.recipients } : {}),
      ...(input.courses ? { courses: input.courses } : {}),
      occurredAt: new Date().toISOString(),
    };
    void this.rabbitMqService
      .pushToQueue(QUEUES.NOTIFICATIONS_DISPATCH, message, { useDLQ: true })
      .catch((error: Error) => this.logger.warn(`notification not queued · ${type} · ${error.message}`));
  }
}
