import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { findBillingGateway } from 'src/domains/billing/payments/gateways/billing-gateways';
import { FindPaymentsService, RecordPaymentEventService } from 'src/domains/billing/payments/services';
import { paymentReturnTarget } from 'src/domains/billing/payments/utils/return-path.util';
import { ProcessBillingPaymentEventService } from './process-billing-payment-event.service';
import { PaymentEventChannel } from '@academyos/enums';

@Injectable()
export class ResolveBillingReturnService {
  private readonly logger = new Logger(ResolveBillingReturnService.name);
  private readonly dashboard: string;
  private readonly appSchemes: string[];

  constructor(
    config: ConfigService,
    private readonly recordPaymentEventService: RecordPaymentEventService,
    private readonly findPaymentsService: FindPaymentsService,
    private readonly processBillingPaymentEventService: ProcessBillingPaymentEventService,
  ) {
    this.dashboard = (config.get<string>('dashboardOrigin') ?? '').replace(/\/+$/, '');
    this.appSchemes = config.get<string[]>('mobileReturnSchemes') ?? [];
  }

  async execute(provider: string, query: Record<string, unknown>, ip: string | null): Promise<string> {
    const gateway = findBillingGateway(provider);
    if (!gateway) return paymentReturnTarget(this.dashboard, null, null);

    const { paymentId, verified, event } = gateway.parseReturn(query);
    const payment = paymentId ? await this.findPaymentsService.byId(paymentId).catch(() => null) : null;
    const target = paymentReturnTarget(this.dashboard, payment?.returnPath, payment ? paymentId : null, {
      url: payment?.appReturnUrl,
      schemes: this.appSchemes,
    });
    if (!verified || !event) return target;

    try {
      const row = await this.recordPaymentEventService.record({
        provider: gateway.key,
        channel: PaymentEventChannel.RETURN,
        verified: true,
        event,
        ip,
      });
      await this.processBillingPaymentEventService.execute({ eventId: String(row._id) });
    } catch (error) {
      this.logger.error(`billing return processing failed · payment=${paymentId}`, error as Error);
    }
    return target;
  }
}
