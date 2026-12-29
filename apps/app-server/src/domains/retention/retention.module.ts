import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { OffersModule } from 'src/domains/commerce/offers/offers.module';
import { OrdersModule } from 'src/domains/commerce/orders/orders.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { ProgressModule } from 'src/domains/courses/progress/progress.module';
import { StudentNoticesModule } from 'src/domains/notifications/notices/student-notices.module';
import { RetentionSettings, RetentionSettingsSchema } from './schemas/retention-settings.schema';
import { StudentNudge, StudentNudgeSchema } from './schemas/student-nudge.schema';
import {
  FindAbandonedCheckoutsService,
  FindAtRiskStudentsService,
  FindStudentContactsService,
  RetentionSettingsService,
  RunCheckoutRecoveryService,
  RunPracticeRemindersService,
  SendStudentNudgesService,
} from './services';

const services = [
  FindAbandonedCheckoutsService,
  FindAtRiskStudentsService,
  FindStudentContactsService,
  RetentionSettingsService,
  RunCheckoutRecoveryService,
  RunPracticeRemindersService,
  SendStudentNudgesService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StudentNudge.name, schema: StudentNudgeSchema },
      { name: RetentionSettings.name, schema: RetentionSettingsSchema },
    ]),
    PlatformAccountsModule,
    AccessModule,
    CoursesModule,
    ProgressModule,
    OrdersModule,
    OffersModule,
    StudentNoticesModule,
    ExamsDomainModule,
  ],
  providers: [...services],
  exports: [...services],
})
export class RetentionDomainModule {}
