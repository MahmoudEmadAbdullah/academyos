import { RenderModule } from 'src/domains/themes/render/render.module';
import { Module } from '@nestjs/common';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { AttendanceDomainModule } from 'src/domains/attendance/attendance.module';
import { CoursesDomainModule } from 'src/domains/courses/courses.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { UsersModule } from 'src/domains/users/users/users.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { StudentRecordResolver } from './student-record.resolver';

@Module({
  imports: [PlatformAccountsModule, AttendanceDomainModule, CoursesDomainModule, ExamsDomainModule, UsersModule, RenderModule, GatewaySharedModule],
  providers: [StudentRecordResolver],
})
export class ApiStudentRecordModule {}
