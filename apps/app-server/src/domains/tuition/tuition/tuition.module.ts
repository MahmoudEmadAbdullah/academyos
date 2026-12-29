import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { AttendanceModule } from 'src/domains/attendance/attendance/attendance.module';
import { OffersModule } from 'src/domains/commerce/offers/offers.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { ClassScheduleModule } from 'src/domains/courses/schedule/schedule.module';
import { TuitionCashClose, TuitionCashCloseSchema } from './schemas/tuition-cash-close.schema';
import { TuitionReminder, TuitionReminderSchema } from './schemas/tuition-reminder.schema';
import { GuardiansDomainModule } from 'src/domains/guardians/guardians.module';
import { StudentNoticesModule } from 'src/domains/notifications/notices/student-notices.module';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { TuitionCharge, TuitionChargeSchema } from './schemas/tuition-charge.schema';
import { TuitionCounter, TuitionCounterSchema, TuitionPayment, TuitionPaymentSchema } from './schemas/tuition-payment.schema';
import { TuitionPrice, TuitionPriceSchema } from './schemas/tuition-price.schema';
import { StudentSubscription, StudentSubscriptionSchema } from './schemas/student-subscription.schema';
import { TuitionSettings, TuitionSettingsSchema } from './schemas/tuition-settings.schema';
import {
  AdjustTuitionService,
  CollectTuitionService,
  EnsureTuitionChargesService,
  FindStudentSubscriptionsService,
  FindTuitionStudentService,
  ManageStudentSubscriptionsService,
  ManageTuitionPricesService,
  RemindExpiringSubscriptionsService,
  SubscriptionPlansService,
  SyncSubscriptionAccessService,
  TuitionCashService,
  TuitionFollowUpService,
  TuitionReportService,
  TuitionSettingsService,
} from './services';

const services = [ManageTuitionPricesService, EnsureTuitionChargesService, CollectTuitionService, AdjustTuitionService, FindTuitionStudentService, TuitionCashService, TuitionFollowUpService, TuitionReportService, TuitionSettingsService, SyncSubscriptionAccessService, ManageStudentSubscriptionsService, FindStudentSubscriptionsService, SubscriptionPlansService, RemindExpiringSubscriptionsService];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TuitionPrice.name, schema: TuitionPriceSchema },
      { name: TuitionCharge.name, schema: TuitionChargeSchema },
      { name: TuitionPayment.name, schema: TuitionPaymentSchema },
      { name: TuitionCounter.name, schema: TuitionCounterSchema },
      { name: TuitionCashClose.name, schema: TuitionCashCloseSchema },
      { name: TuitionReminder.name, schema: TuitionReminderSchema },
      { name: StudentSubscription.name, schema: StudentSubscriptionSchema },
      { name: TuitionSettings.name, schema: TuitionSettingsSchema },
    ]),
    PlatformAccountsModule,
    AttendanceModule,
    AccessModule,
    CoursesModule,
    ClassScheduleModule,
    OffersModule,
    GuardiansDomainModule,
    StudentNoticesModule,
    NotifyModule,
  ],
  providers: [...services],
  exports: [MongooseModule, OffersModule, ...services],
})
export class TuitionModule {}
