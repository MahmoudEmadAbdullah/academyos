import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { Module } from '@nestjs/common';
import { UsersModule } from 'src/domains/users/users/users.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminBillingModule } from 'src/domains/billing/admin-billing/admin-billing.module';
import { AdminPlatformsModule } from 'src/domains/platforms/admin-platforms/admin-platforms.module';
import { AdminBillingResolver, AdminTopUpProofField } from './billing.resolver';
import { AdminSubscriptionsResolver } from './subscriptions.resolver';
import { AdminPlansResolver } from './plans-admin.resolver';
import { AdminPromoCodesResolver } from './promo-codes.resolver';
import { AdminPaymentsResolver } from './payments.resolver';

@Module({
  imports: [GatewaySharedModule, UsersModule, AdminBillingModule, AdminPlatformsModule, NotifyModule],
  providers: [AdminBillingResolver, AdminTopUpProofField, AdminSubscriptionsResolver, AdminPlansResolver, AdminPromoCodesResolver, AdminPaymentsResolver],
})
export class AdminBillingDomainModule {}
