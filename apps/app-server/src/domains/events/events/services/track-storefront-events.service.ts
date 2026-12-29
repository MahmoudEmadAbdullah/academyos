import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { SESSION_UNIQUE_EVENTS, STOREFRONT_EVENTS, TRACK_BATCH_MAX, TRACK_ENTITY_KINDS, TRACK_RATE_PER_MINUTE, VIDEO_MILESTONES } from 'src/shared/constants';
import { RedisService } from 'src/infra/redis/redis.service';
import { cleanDimension, cleanSource } from '../utils/source-key.util';
import { parseUserAgent } from '../utils/user-agent.util';
import { EmitEventService } from './emit-event.service';
import {
  BusinessEvents,
  EventActorType,
  EventRecordType,
  StorefrontEvents,
} from '@academyos/enums';

export interface TrackedEvent {
  id: string;
  type: string;
  path?: string | null;
  entity?: { kind: string; id: string } | null;
  value?: number | null;
  term?: string | null;
}

export interface TrackStorefrontInput {
  platform: string;
  visitor: string;
  session: string;
  platformAccount?: string | null;
  events: TrackedEvent[];
  referrer?: string | null;
  ownHost?: string | null;
  utm?: { source?: string | null; medium?: string | null; campaign?: string | null } | null;
  ip?: string | null;
  userAgent?: string | null;
  country?: string | null;
  city?: string | null;
}

const ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
const ENTITY_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;
const BOT_PATTERN = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor/i;

const IDENTIFIED_TTL_SEC = 30 * 24 * 60 * 60;

@Injectable()
export class TrackStorefrontEventsService {
  private readonly logger = new Logger(TrackStorefrontEventsService.name);

  constructor(
    private readonly emitEventService: EmitEventService,
    private readonly redisService: RedisService,
  ) {}

  async execute(input: TrackStorefrontInput): Promise<number> {
    if (!ID_PATTERN.test(input.visitor) || !ID_PATTERN.test(input.session)) return 0;
    if (input.userAgent && BOT_PATTERN.test(input.userAgent)) return 0;

    const events = (Array.isArray(input.events) ? input.events : [])
      .slice(0, TRACK_BATCH_MAX)
      .filter((event) => event && STOREFRONT_EVENTS.has(event.type) && ID_PATTERN.test(event.id));
    if (!events.length) return 0;

    const allowed = await this.allow(input.platform, input.ip ?? null, events.length);
    if (!allowed) return 0;

    const external = hostOf(input.referrer);
    const referrer = external && external !== cleanSource(input.ownHost) ? external : null;
    const utm = {
      source: cleanSource(input.utm?.source),
      medium: cleanSource(input.utm?.medium),
      campaign: cleanSource(input.utm?.campaign),
    };
    const context = {
      referrer,
      utm: utm.source || utm.medium || utm.campaign ? utm : null,
      source: utm.source ?? referrer ?? 'direct',
      ...parseUserAgent(input.userAgent),
      country: /^[A-Za-z]{2}$/.test(input.country ?? '') ? input.country!.toUpperCase() : null,
      city: cleanDimension(input.city),
    };

    const actor = input.platformAccount
      ? { kind: EventActorType.STUDENT, id: input.platformAccount }
      : { kind: EventActorType.VISITOR, id: null };

    for (const event of events) {
      const entity =
        event.entity && TRACK_ENTITY_KINDS.has(event.entity.kind) && ENTITY_ID_PATTERN.test(event.entity.id)
          ? event.entity
          : null;

      const value = typeof event.value === 'number' && Number.isFinite(event.value) ? event.value : null;

      let dedupeKey = `sf:${event.id}`;
      if (event.type === StorefrontEvents.VIDEO_MILESTONE) {
        if (!entity || entity.kind !== 'lesson' || value === null || !VIDEO_MILESTONES.has(value)) continue;
        const who = input.platformAccount ?? input.visitor;
        dedupeKey = `sf:video_milestone:${input.platform}:${who}:${entity.id}:${value}`;
      }

      void this.emitEventService.execute({
        recordType: EventRecordType.STOREFRONT,
        type: event.type,
        platform: input.platform,
        entity,
        actor,
        visitor: input.visitor,
        session: input.session,
        context,
        payload: {
          path: cleanPath(event.path),
          value,
          term: event.type === StorefrontEvents.SEARCH_PERFORMED ? cleanText(event.term) : null,
        },
        dedupeKey,
        countKey: SESSION_UNIQUE_EVENTS.has(event.type)
          ? `sf:${event.type}:${input.platform}:${input.session}:${entity?.id ?? ''}`
          : null,
      });
    }

    if (input.platformAccount) await this.identify(input.platform, input.visitor, input.platformAccount);

    return events.length;
  }

  private async identify(platform: string, visitor: string, platformAccount: string): Promise<void> {
    const key = `events:identified:${platform}:${visitor}:${platformAccount}`;
    try {
      if (await this.redisService.get(key)) return;
      await this.redisService.set(key, '1', IDENTIFIED_TTL_SEC);
    } catch {
    }

    void this.emitEventService.execute({
      type: BusinessEvents.VISITOR_IDENTIFIED,
      platform,
      entity: { kind: 'platform_account', id: platformAccount },
      actor: { kind: EventActorType.STUDENT, id: platformAccount },
      visitor,
      dedupeKey: `visitor_identified:${platform}:${visitor}:${platformAccount}`,
    });
  }

  private async allow(platform: string, ip: string | null, count: number): Promise<boolean> {
    const client = this.redisService.getClient();
    if (!client || !ip) return true;

    const who = createHash('sha256').update(ip).digest('hex').slice(0, 16);
    const key = `events:rate:${platform}:${who}:${Math.floor(Date.now() / 60_000)}`;
    try {
      const total = await client.incrby(key, count);
      if (total === count) await client.expire(key, 90);
      return total <= TRACK_RATE_PER_MINUTE;
    } catch (error) {
      this.logger.warn(`rate limit skipped · ${(error as Error).message}`);
      return true;
    }
  }
}

const cleanPath = (path: string | null | undefined): string | null => {
  if (typeof path !== 'string' || !path.startsWith('/')) return null;
  return path.split(/[?#]/)[0].slice(0, 200);
};

const cleanText = (value: string | null | undefined): string | null =>
  typeof value === 'string' ? value.trim().slice(0, 80) || null : null;

const hostOf = (referrer: string | null | undefined): string | null => {
  if (!referrer) return null;
  try {
    return cleanSource(new URL(referrer).hostname);
  } catch {
    return null;
  }
};

