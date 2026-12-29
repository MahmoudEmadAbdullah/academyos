import { Injectable, Logger } from '@nestjs/common';
import { HandleGatewayEventService } from 'src/domains/commerce/orders/services';
import { FindPaymentInstallationService } from 'src/domains/commerce/payment-installations/services';
import { PlatformPaymentEventMessage } from '../dto/platform-payment-event.message';

@Injectable()
export class ProcessPaymentWebhookService {
  private readonly logger = new Logger(ProcessPaymentWebhookService.name);

  constructor(
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly handleGatewayEventService: HandleGatewayEventService,
  ) {}

  async execute({ installation: id, event }: PlatformPaymentEventMessage): Promise<void> {
    const installation = await this.findPaymentInstallationService.forWebhook(id);
    if (!installation) {
      this.logger.warn(`payment event for removed installation ${id} · order ${event.orderCode}`);
      return;
    }
    await this.handleGatewayEventService.execute(installation, event, 'webhook');
  }
}
