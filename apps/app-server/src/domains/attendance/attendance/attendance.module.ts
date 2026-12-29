import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { ClassScheduleModule } from 'src/domains/courses/schedule/schedule.module';
import { AttendanceRecord, AttendanceRecordSchema } from './schemas/attendance-record.schema';
import {
  CheckInAttendanceService,
  CloseAttendanceService,
  FindAttendanceDeskService,
  FindAttendanceSheetService,
  FindAttendanceOverviewService,
  FindCenterStatsService,
  FindSessionAttendanceService,
  FindStudentAttendanceService,
  FindSessionRosterService,
  IssueAttendanceCodeService,
  SetAttendanceService,
} from './services';

const services = [
  FindSessionRosterService,
  IssueAttendanceCodeService,
  CheckInAttendanceService,
  FindSessionAttendanceService,
  SetAttendanceService,
  CloseAttendanceService,
  FindAttendanceDeskService,
  FindAttendanceSheetService,
  FindAttendanceOverviewService,
  FindStudentAttendanceService,
  FindCenterStatsService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: AttendanceRecord.name, schema: AttendanceRecordSchema }]),
    PlatformAccountsModule,
    CoursesModule,
    AccessModule,
    ClassScheduleModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class AttendanceModule {}
