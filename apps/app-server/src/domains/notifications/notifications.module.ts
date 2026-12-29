import { Module } from '@nestjs/common';
import { EmailsModule } from './emails/emails.module';
import { StudentNoticesModule } from './notices/student-notices.module';
import { NotificationInboxModule } from './inbox/inbox.module';
import { NotifyModule } from './notify/notify.module';

@Module({
  imports: [EmailsModule, StudentNoticesModule, NotificationInboxModule, NotifyModule],
  exports: [EmailsModule, StudentNoticesModule, NotificationInboxModule, NotifyModule],
})
export class NotificationsDomainModule {}
