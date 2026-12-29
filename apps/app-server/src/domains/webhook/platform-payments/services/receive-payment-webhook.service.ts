import { Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import {
  FindPaymentInstallationService,
  InstallationConfigService,
} from 'src/domains/commerce/payment-installations/services';
import { PaymentInstallationDocument } from 'src/domains/commerce/payment-installations/schemas/payment-installation.schema';
import { WebhookRequest } from 'src/domains/commerce/payment-providers/payment-provider.types';
import { getProvider } from 'src/domains/commerce/payment-providers/payment-providers.registry';
import { PlatformPaymentEventMessage } from '../dto/platform-payment-event.message';
import { ProcessPaymentWebhookService } from './process-payment-webhook.service';

@Injectable()
export class ReceivePaymentWebhookService {
  private readonly logger = new Logger(ReceivePaymentWebhookService.name);

  constructor(
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly installationConfigService: InstallationConfigService,
    private readonly processPaymentWebhookService: ProcessPaymentWebhookService,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(installationId: string, request: WebhookRequest): Promise<void> {
    const installation = await this.findPaymentInstallationService.forWebhook(installationId);
    const gateway = installation ? getProvider(installation.provider).gateway : undefined;
    if (!installation || !gateway) throw new NotFoundException();

    if (!(await this.verify(gateway, installation, request))) {
      this.logger.warn(`⚠️ webhook signature rejected · installation=${installationId}`);
      throw new UnauthorizedException();
    }

    installation.lastWebhookAt = new Date();
    await installation.save();

    const event = gateway.parseWebhook(request.body);
    if (!event?.orderCode) return;

    const message: PlatformPaymentEventMessage = { installation: String(installation._id), event };
    if (!(await this.rabbitMqService.pushToQueue(QUEUES.PAYMENT_GATEWAY_EVENT, message, { useDLQ: true }))) {
      this.logger.error(`queue unavailable — handling ${event.orderCode} inline`);
      await this.processPaymentWebhookService.execute(message);
    }
  }

  private async verify(
    gateway: NonNullable<ReturnType<typeof getProvider>['gateway']>,
    installation: PaymentInstallationDocument,
    request: WebhookRequest,
  ): Promise<boolean> {
    try {
      return await gateway.verifyWebhook(request, this.installationConfigService.resolve(installation));
    } catch (error) {
      this.logger.error(`webhook verification errored · installation=${String(installation._id)}`, error as Error);
      return false;
    }
  }
}
