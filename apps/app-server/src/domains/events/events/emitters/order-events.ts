import { Injectable } from '@nestjs/common';
import { EmitEventService } from '../services/emit-event.service';
import { BusinessEvents, EventActorType } from '@academyos/enums';

type Id = { toString(): string } | string;

export interface OrderEventSource {
  _id: Id;
  platform: Id;
  platformAccount: Id;
  code: string;
  provider?: string | null;
  snapshot: { scope: string; amountMinor: number; currency: string; course?: Id | null };
}

@Injectable()
export class OrderEvents {
  constructor(private readonly emitEventService: EmitEventService) {}

  created(order: OrderEventSource): void {
    this.emit(BusinessEvents.ORDER_CREATED, order, student(order), `order_created:${String(order._id)}`);
  }

  proofSubmitted(order: OrderEventSource): void {
    this.emit(BusinessEvents.PROOF_SUBMITTED, order, student(order), null);
  }

  paid(order: OrderEventSource, by?: Id | null): void {
    this.emit(BusinessEvents.ORDER_PAID, order, staffOrSystem(by), `order_paid:${String(order._id)}`);
  }

  rejected(order: OrderEventSource, by: Id): void {
    this.emit(BusinessEvents.ORDER_REJECTED, order, staffOrSystem(by), null);
  }

  refunded(order: OrderEventSource, by: Id): void {
    this.emit(BusinessEvents.ORDER_REFUNDED, order, staffOrSystem(by), `order_refunded:${String(order._id)}`);
  }

  private emit(
    type: BusinessEvents,
    order: OrderEventSource,
    actor: { kind: EventActorType; id?: Id | null },
    dedupeKey: string | null,
  ): void {
    void this.emitEventService.execute({
      type,
      platform: order.platform,
      entity: { kind: 'order', id: order._id },
      actor,
      dedupeKey,
      payload: {
        code: order.code,
        platformAccount: String(order.platformAccount),
        provider: order.provider ?? null,
        scope: order.snapshot.scope,
        course: order.snapshot.course ? String(order.snapshot.course) : null,
        amountMinor: order.snapshot.amountMinor,
        currency: order.snapshot.currency,
      },
    });
  }
}

const student = (order: OrderEventSource) => ({ kind: EventActorType.STUDENT, id: order.platformAccount });

const staffOrSystem = (by?: Id | null) =>
  by ? { kind: EventActorType.STAFF, id: by } : { kind: EventActorType.SYSTEM, id: null };
