import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InstallationConfigService } from '../../payment-installations/services';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { GatewayEvent } from '../../payment-providers/payment-provider.types';
import { PaymentInstallationDocument } from '../../payment-installations/schemas/payment-installation.schema';
import { Order, OrderDocument } from '../schemas/order.schema';
import { FulfillOrderService } from './fulfill-order.service';
import { OrderStatus } from '@academyos/enums';

@Injectable()
export class HandleGatewayEventService {
  private readonly logger = new Logger(HandleGatewayEventService.name);

  constructor(
    @InjectModel(Order.name) private readonly model: Model<OrderDocument>,
    private readonly fulfillOrderService: FulfillOrderService,
    private readonly installationConfigService: InstallationConfigService,
  ) {}

  async execute(installation: PaymentInstallationDocument, event: GatewayEvent, kind: 'webhook' | 'sync'): Promise<void> {
    const order = await this.model.findOne({
      platform: installation.platform,
      installation: installation._id,
      code: event.orderCode,
    });
    if (!order) {
      this.logger.warn(`gateway event for unknown order ${event.orderCode} · installation=${String(installation._id)}`);
      return;
    }

    if (event.status === 'pending') {
      const ref = event.providerRef ?? order.providerRef;
      if (kind === 'webhook' && ref) await this.askGateway(installation, ref);
      return;
    }

    const claimed = await this.model.updateOne(
      { _id: order._id, processedTransactions: { $ne: event.providerTransactionId } },
      { $push: { processedTransactions: event.providerTransactionId } },
    );
    if (!claimed.modifiedCount) return;

    const amountMatches =
      event.amountMinor === order.snapshot.amountMinor && event.currency === order.snapshot.currency;

    if (event.status === 'paid' && !amountMatches) {
      this.logger.error(`amount mismatch · ${order.code} · got ${event.amountMinor} ${event.currency}`);
      await this.model.updateOne(
        { _id: order._id },
        {
          $set: { status: OrderStatus.AWAITING_REVIEW },
          $push: { events: { at: new Date(), kind, note: `مبلغ مختلف: ${event.amountMinor} ${event.currency}` } },
        },
      );
      return;
    }

    if (event.status === 'paid') {
      await this.fulfillOrderService.execute(order._id as Types.ObjectId, { kind, note: event.providerTransactionId });
      return;
    }

    await this.model.updateOne(
      { _id: order._id, status: OrderStatus.PENDING },
      { $push: { events: { at: new Date(), kind: 'failed', note: event.providerTransactionId } } },
    );
  }

  private async askGateway(installation: PaymentInstallationDocument, providerRef: string): Promise<void> {
    const gateway = getProvider(installation.provider).gateway;
    if (!gateway) return;
    const settled = await gateway.fetchStatus(providerRef, this.installationConfigService.resolve(installation));
    if (settled && settled.status !== 'pending') await this.execute(installation, settled, 'sync');
  }
}
