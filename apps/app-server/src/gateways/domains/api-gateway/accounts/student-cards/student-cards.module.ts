import { Module } from '@nestjs/common';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { AttendanceDomainModule } from 'src/domains/attendance/attendance.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { StudentCardsResolver } from './student-cards.resolver';

@Module({
  imports: [PlatformAccountsModule, AttendanceDomainModule, ExamsDomainModule, GatewaySharedModule],
  providers: [StudentCardsResolver],
})
export class ApiStudentCardsModule {}
