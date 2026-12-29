import { Module } from '@nestjs/common';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { TuitionDomainModule } from 'src/domains/tuition/tuition.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { TuitionResolver } from './tuition.resolver';
import { TuitionCashResolver } from './tuition-cash.resolver';
import { TuitionFollowUpResolver } from './tuition-follow-up.resolver';
import { StudentSubscriptionsResolver } from './student-subscriptions.resolver';

@Module({
  imports: [TuitionDomainModule, ExamsDomainModule, GatewaySharedModule],
  providers: [TuitionResolver, TuitionCashResolver, TuitionFollowUpResolver, StudentSubscriptionsResolver],
})
export class ApiTuitionDomainModule {}
