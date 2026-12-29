import { Module } from '@nestjs/common';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { MongooseModule } from '@nestjs/mongoose';
import { SharingAlert, SharingAlertSchema } from './schemas/sharing-alert.schema';
import { StudentAccess, StudentAccessSchema } from './schemas/student-access.schema';
import { FindSharingAlertsService, RecordStudentAccessService } from './services';

@Module({
  imports: [
    NotifyModule,
    MongooseModule.forFeature([
      { name: StudentAccess.name, schema: StudentAccessSchema },
      { name: SharingAlert.name, schema: SharingAlertSchema },
    ]),
  ],
  providers: [RecordStudentAccessService, FindSharingAlertsService],
  exports: [RecordStudentAccessService, FindSharingAlertsService],
})
export class SharingModule {}
