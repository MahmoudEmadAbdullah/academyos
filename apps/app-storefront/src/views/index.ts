import type { Messages } from '@/lib/i18n';
import type { ComponentType } from 'react';
import type { AccountViewProps } from './account/model';
import type { CertificateViewProps } from './certificate/model';
import type { CheckoutViewProps } from './checkout/model';
import type { CourseViewProps } from './course/model';
import type { ExamViewProps } from './exam/model';
import type { ExamRow, ExamsViewProps } from './exams/model';
import type { LegalViewPage, LegalViewProps } from './legal/model';
import type { LessonViewProps, OpenLessonProps } from './lesson/model';
import type { OrderViewProps } from './order/model';
import type { OrdersViewProps } from './orders/model';
import type { PlanRow, PlansViewProps } from './plans/model';
import type { PracticeViewProps } from './practice/model';
import type { ProfileViewProps } from './profile/model';
import type { ScheduleDay, ScheduleRow, ScheduleViewProps } from './schedule/model';
import type { GuardianViewProps } from './guardian/model';

export interface LoadingViewProps {
  m: Messages;
}

export interface ThemeViews {
  course: ComponentType<CourseViewProps>;
  courseLoading: ComponentType<LoadingViewProps>;
  lesson: ComponentType<LessonViewProps>;
  lessonLoading: ComponentType<LoadingViewProps>;
  accountLoading: ComponentType<LoadingViewProps>;
  checkoutLoading: ComponentType<LoadingViewProps>;
  profile: ComponentType<ProfileViewProps>;
  schedule: ComponentType<ScheduleViewProps>;
  guardian: ComponentType<GuardianViewProps>;
  legal: ComponentType<LegalViewProps>;
  account: ComponentType<AccountViewProps>;
  orders: ComponentType<OrdersViewProps>;
  order: ComponentType<OrderViewProps>;
  plans: ComponentType<PlansViewProps>;
  checkout: ComponentType<CheckoutViewProps>;
  exams: ComponentType<ExamsViewProps>;
  exam: ComponentType<ExamViewProps>;
  practice: ComponentType<PracticeViewProps>;
  certificate: ComponentType<CertificateViewProps>;
}

export type {
  AccountViewProps,
  CertificateViewProps,
  CheckoutViewProps,
  ExamRow,
  ExamViewProps,
  ExamsViewProps,
  CourseViewProps,
  LegalViewPage,
  LegalViewProps,
  LessonViewProps,
  OpenLessonProps,
  OrderViewProps,
  OrdersViewProps,
  PlanRow,
  PlansViewProps,
  PracticeViewProps,
  ProfileViewProps,
  ScheduleRow,
  ScheduleDay,
  ScheduleViewProps,
  GuardianViewProps,
};
