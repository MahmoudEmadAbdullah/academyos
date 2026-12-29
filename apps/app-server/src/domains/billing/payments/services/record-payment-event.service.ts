import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BillingGatewayEvent } from '../gateways/billing-gateway.types';
import { PaymentEvent, PaymentEventDocument, rejectedEventExpiry } from '../schemas/payment-event.schema';
import { BillingGatewayKey, PaymentEventChannel, PaymentEventOutcome } from '@academyos/enums';

export interface RecordPaymentEventInput {
  provider: BillingGatewayKey;
  channel: PaymentEventChannel;
  verified: boolean;
  event: BillingGatewayEvent | null;
  raw?: unknown;
  ip?: string | null;
}

@Injectable()
export class RecordPaymentEventService {
  constructor(@InjectModel(PaymentEvent.name) private readonly model: Model<PaymentEventDocument>) {}

  record(input: RecordPaymentEventInput): Promise<PaymentEventDocument> {
    const { event } = input;
    return this.model.create({
      provider: input.provider,
      channel: input.channel,
      verified: input.verified,
      payment: event?.paymentId && Types.ObjectId.isValid(event.paymentId) ? new Types.ObjectId(event.paymentId) : null,
      providerTransactionId: event?.providerTransactionId || null,
      status: event?.status ?? null,
      totalMinor: Number.isFinite(event?.totalMinor) ? event!.totalMinor : null,
      currency: event?.currency || null,
      method: event?.method ?? null,
      message: event?.message ?? null,
      raw: event?.raw ?? input.raw ?? null,
      ip: input.ip ?? null,
      outcome: input.verified ? null : PaymentEventOutcome.REJECTED,
      expiresAt: input.verified ? null : rejectedEventExpiry(),
    });
  }

  async settle(eventId: string, outcome: PaymentEventOutcome): Promise<void> {
    await this.model.updateOne({ _id: new Types.ObjectId(eventId) }, { $set: { outcome } });
  }

  findById(eventId: string): Promise<PaymentEventDocument | null> {
    if (!Types.ObjectId.isValid(eventId)) return Promise.resolve(null);
    return this.model.findById(eventId).exec();
  }
}
