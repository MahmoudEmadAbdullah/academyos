import { Module } from '@nestjs/common';
import { OrdersModule } from 'src/domains/commerce/orders/orders.module';
import { ReviewsModule } from 'src/domains/courses/reviews/reviews.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { SharingModule } from 'src/domains/protection/sharing/sharing.module';
import { GuardiansDomainModule } from 'src/domains/guardians/guardians.module';
import { TuitionDomainModule } from 'src/domains/tuition/tuition.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformNavCountsResolver } from './nav-counts.resolver';

@Module({
  imports: [OrdersModule, ReviewsModule, ExamsDomainModule, SharingModule, GuardiansDomainModule, TuitionDomainModule, GatewaySharedModule],
  providers: [PlatformNavCountsResolver],
})
export class ApiPlatformNavCountsModule {}
