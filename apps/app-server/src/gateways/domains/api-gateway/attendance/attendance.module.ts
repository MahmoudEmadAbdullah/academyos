import { Module } from '@nestjs/common';
import { AttendanceDomainModule } from 'src/domains/attendance/attendance.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AttendanceResolver } from './attendance.resolver';
import { CenterAnalyticsResolver } from './center-analytics.resolver';
import { OverviewPulseResolver } from './overview-pulse.resolver';
import { TodayDeskResolver } from './today-desk.resolver';
import { CoursesDomainModule } from 'src/domains/courses/courses.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { GuardiansDomainModule } from 'src/domains/guardians/guardians.module';
import { TuitionDomainModule } from 'src/domains/tuition/tuition.module';
import { RetentionDomainModule } from 'src/domains/retention/retention.module';

@Module({
  imports: [AttendanceDomainModule, CoursesDomainModule, ExamsDomainModule, GuardiansDomainModule, TuitionDomainModule, RetentionDomainModule, GatewaySharedModule],
  providers: [AttendanceResolver, TodayDeskResolver, OverviewPulseResolver, CenterAnalyticsResolver],
})
export class ApiAttendanceDomainModule {}
