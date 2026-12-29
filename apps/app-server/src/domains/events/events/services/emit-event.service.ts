import { Injectable, Logger } from '@nestjs/common';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { EventMessage } from '../dto/event.message';
import { EventActorType, EventRecordType } from '@academyos/enums';

type Id = { toString(): string } | string;

export interface EmitEventInput {
  type: string;
  recordType?: EventRecordType;
  version?: number;
  platform?: Id | null;
  entity?: { kind: string; id: Id } | null;
  actor?: { kind: EventActorType; id?: Id | null } | null;
  visitor?: string | null;
  session?: string | null;
  context?: Record<string, unknown> | null;
  payload?: Record<string, unknown> | null;
  dedupeKey?: string | null;
  countKey?: string | null;
  occurredAt?: Date;
}

@Injectable()
export class EmitEventService {
  private readonly logger = new Logger(EmitEventService.name);

  constructor(private readonly rabbitMqService: RabbitMqService) {}

  async execute(input: EmitEventInput): Promise<void> {
    try {
      const message: EventMessage = {
        recordType: input.recordType ?? EventRecordType.BUSINESS,
        type: input.type,
        version: input.version ?? 1,
        platform: input.platform ? String(input.platform) : null,
        entity: input.entity ? { kind: input.entity.kind, id: String(input.entity.id) } : null,
        actor: input.actor
          ? { kind: input.actor.kind, id: input.actor.id ? String(input.actor.id) : null }
          : null,
        visitor: input.visitor ?? null,
        session: input.session ?? null,
        context: input.context ?? null,
        payload: input.payload ?? null,
        occurredAt: (input.occurredAt ?? new Date()).toISOString(),
        dedupeKey: input.dedupeKey ?? null,
        countKey: input.countKey ?? null,
      };

      await this.rabbitMqService.pushToQueue(QUEUES.BUSINESS_EVENTS, message, { useDLQ: true });
    } catch (error) {
      this.logger.error(`event dropped · ${input.type} · ${(error as Error).message}`);
    }
  }
}
