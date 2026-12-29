import { SendEmailOtpConsumer } from './notifications/send-email-otp.consumer';
import { SendEmailNoticeConsumer } from './notifications/send-email-notice.consumer';
import { PlatformPaymentEventConsumer } from './webhook/platform-payment-event.consumer';
import { BillingPaymentEventConsumer } from './webhook/billing-payment-event.consumer';
import { ProcessMediaImageConsumer } from './media/process-media-image.consumer';
import { TranscodeMediaVideoConsumer } from './media/transcode-media-video.consumer';
import { RecordEventConsumer } from './events/record-event.consumer';
import { GradeEssaysConsumer } from './exams/grade-essays.consumer';
import { PaperScanConsumer } from './exams/paper-scan.consumer';
import { PaperGradeConsumer } from './exams/paper-grade.consumer';
import { DispatchNotificationConsumer } from './notifications/dispatch-notification.consumer';
import { ModerateCommunityConsumer } from './community/moderate-community.consumer';

export * from './base.consumer';
export * from './notifications/send-email-otp.consumer';
export * from './webhook/platform-payment-event.consumer';
export * from './webhook/billing-payment-event.consumer';
export * from './media/process-media-image.consumer';
export * from './media/transcode-media-video.consumer';
export * from './events/record-event.consumer';
export * from './exams/grade-essays.consumer';
export * from './exams/paper-scan.consumer';
export * from './exams/paper-grade.consumer';
export * from './notifications/dispatch-notification.consumer';
export * from './community/moderate-community.consumer';

export const CONSUMERS = [SendEmailOtpConsumer, SendEmailNoticeConsumer, PlatformPaymentEventConsumer, BillingPaymentEventConsumer, ProcessMediaImageConsumer, TranscodeMediaVideoConsumer, RecordEventConsumer, GradeEssaysConsumer, PaperScanConsumer, PaperGradeConsumer, DispatchNotificationConsumer, ModerateCommunityConsumer];
