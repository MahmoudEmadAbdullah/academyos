import { Module } from '@nestjs/common';
import { OrdersModule } from 'src/domains/commerce/orders/orders.module';
import { PaymentInstallationsModule } from 'src/domains/commerce/payment-installations/payment-installations.module';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { ProcessPaymentWebhookService, ReceivePaymentWebhookService, ResolvePaymentReturnService } from './services';

const services = [ProcessPaymentWebhookService, ReceivePaymentWebhookService, ResolvePaymentReturnService];

@Module({
  imports: [PaymentInstallationsModule, OrdersModule, PlatformsModule],
  providers: [...services],
  exports: [...services],
})
export class PlatformPaymentsWebhookModule {}
