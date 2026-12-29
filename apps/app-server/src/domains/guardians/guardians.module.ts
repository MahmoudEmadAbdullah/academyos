import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { StudentNoticesModule } from 'src/domains/notifications/notices/student-notices.module';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { GuardianMessage, GuardianMessageSchema } from './schemas/guardian-message.schema';
import { GuardianSettings, GuardianSettingsSchema } from './schemas/guardian-settings.schema';
import { PlatformWhatsapp, PlatformWhatsappSchema } from './schemas/platform-whatsapp.schema';
import { GuardianLink, GuardianLinkSchema } from './schemas/guardian-link.schema';
import { GuardianReport, GuardianReportSchema } from './schemas/guardian-report.schema';
import * as guardians from './services';

const services = Object.values(guardians) as Array<new (...args: never[]) => unknown>;

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GuardianSettings.name, schema: GuardianSettingsSchema },
      { name: GuardianMessage.name, schema: GuardianMessageSchema },
      { name: PlatformWhatsapp.name, schema: PlatformWhatsappSchema },
      { name: GuardianLink.name, schema: GuardianLinkSchema },
      { name: GuardianReport.name, schema: GuardianReportSchema },
    ]),
    ExamsDomainModule,
    PlatformAccountsModule,
    StudentNoticesModule,
    NotifyModule,
  ],
  providers: [...services],
  exports: [...services],
})
export class GuardiansDomainModule {}
