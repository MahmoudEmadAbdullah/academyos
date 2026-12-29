import { AccessModule } from 'src/domains/courses/access/access.module';
import { Module } from '@nestjs/common';
import { GuardiansDomainModule } from 'src/domains/guardians/guardians.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { GuardiansResolver } from './guardians.resolver';
import { GuardianLinksResolver } from './guardian-links.resolver';
import { GuardianReportsResolver } from './guardian-reports.resolver';
import { AccountAuthModule } from 'src/domains/accounts/account-auth/account-auth.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { AttendanceDomainModule } from 'src/domains/attendance/attendance.module';
import { CoursesDomainModule } from 'src/domains/courses/courses.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { ApiAuthModule } from '../users/auth/auth.module';

@Module({
  imports: [
    GuardiansDomainModule,
    GatewaySharedModule,
    AccessModule,
    AccountAuthModule,
    ApiAuthModule,
    PlatformAccountsModule,
    CoursesDomainModule,
    AttendanceDomainModule,
    ExamsDomainModule,
  ],
  providers: [GuardiansResolver, GuardianLinksResolver, GuardianReportsResolver],
})
export class ApiGuardiansDomainModule {}
