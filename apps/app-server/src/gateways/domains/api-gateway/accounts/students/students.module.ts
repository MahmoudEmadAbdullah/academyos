import { Module } from '@nestjs/common';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { AccountsModule } from 'src/domains/accounts/accounts/accounts.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { PlatformStudentsQuery } from './queries/platform-students.query';
import { PlatformStudentsSummaryQuery } from './queries/platform-students-summary.query';
import { SetStudentStatusMutation } from './mutations/set-student-status.mutation';
import { AddStudentMutation } from './mutations/add-student.mutation';
import { StudentRosterResolver } from './roster/student-roster.resolver';
import { TuitionDomainModule } from 'src/domains/tuition/tuition.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';

@Module({
  imports: [PlatformAccountsModule, AccountsModule, GatewaySharedModule, AccessModule, TuitionDomainModule, ExamsDomainModule],
  providers: [PlatformStudentsQuery, PlatformStudentsSummaryQuery, SetStudentStatusMutation, AddStudentMutation, StudentRosterResolver],
})
export class ApiStudentsModule {}
