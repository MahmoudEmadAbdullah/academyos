import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { COUNTED_EVENTS, EVENT_RETENTION_MS } from 'src/shared/constants';
import { EventMessage } from '../dto/event.message';
import { Event, EventDocument } from '../schemas/event.schema';
import { PlatformDailyStats, PlatformDailyStatsDocument } from '../schemas/platform-daily-stats.schema';
import { dayKey } from '../utils/day-key.util';
import { encodeSourceKey } from '../utils/source-key.util';
import { VISIT_DIMENSIONS } from '@academyos/constants';
import { BusinessEvents, StorefrontEvents } from '@academyos/enums';

@Injectable()
export class RecordEventService {
  constructor(
    @InjectModel(Event.name) private readonly eventModel: Model<EventDocument>,
    @InjectModel(PlatformDailyStats.name) private readonly statsModel: Model<PlatformDailyStatsDocument>,
  ) {}

  async execute(message: EventMessage): Promise<void> {
    const occurredAt = new Date(message.occurredAt);
    const retention = EVENT_RETENTION_MS[message.recordType] ?? null;
    const platform = message.platform ? new Types.ObjectId(message.platform) : null;

    const row = {
      recordType: message.recordType,
      type: message.type,
      version: message.version,
      platform,
      entity: message.entity,
      actor: message.actor,
      visitor: message.visitor,
      session: message.session,
      context: message.context,
      payload: message.payload,
      occurredAt,
      dedupeKey: message.dedupeKey,
      expiresAt: retention ? new Date(occurredAt.getTime() + retention) : null,
    };

    let counted = true;
    try {
      await this.eventModel.create({ ...row, countKey: message.countKey ?? null });
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      if (!collidedOn(error, 'countKey')) return;

      counted = false;
      try {
        await this.eventModel.create({ ...row, countKey: null });
      } catch (retry) {
        if (isDuplicate(retry)) return;
        throw retry;
      }
    }

    if (!counted || !platform || !COUNTED_EVENTS.has(message.type)) return;

    const amountMinor = Number(message.payload?.amountMinor);
    const money = Number.isFinite(amountMinor) ? amountMinor : 0;
    const revenue =
      message.type === BusinessEvents.ORDER_PAID
        ? money
        : message.type === BusinessEvents.ORDER_REFUNDED
          ? -money
          : 0;
    const currency = typeof message.payload?.currency === 'string' ? message.payload.currency : null;

    const source =
      message.type === StorefrontEvents.SESSION_STARTED && typeof message.context?.source === 'string'
        ? message.context.source
        : null;

    const dimensions: Record<string, number> = {};
    if (message.type === StorefrontEvents.SESSION_STARTED) {
      for (const dimension of VISIT_DIMENSIONS) {
        const value = message.context?.[dimension];
        if (typeof value === 'string' && value) dimensions[`breakdowns.${dimension}.${encodeSourceKey(value)}`] = 1;
      }
    }

    await this.statsModel.updateOne(
      { platform, day: dayKey(occurredAt) },
      {
        $inc: {
          [`counts.${message.type}`]: 1,
          ...(revenue ? { revenueMinor: revenue } : {}),
          ...(source ? { [`sources.${encodeSourceKey(source)}`]: 1 } : {}),
          ...dimensions,
        },
        ...(revenue && currency ? { $set: { currency } } : {}),
      },
      { upsert: true },
    );
  }
}

const isDuplicate = (error: unknown): boolean => (error as { code?: number }).code === 11000;

const collidedOn = (error: unknown, field: string): boolean =>
  Boolean((error as { keyPattern?: Record<string, unknown> }).keyPattern?.[field]);
