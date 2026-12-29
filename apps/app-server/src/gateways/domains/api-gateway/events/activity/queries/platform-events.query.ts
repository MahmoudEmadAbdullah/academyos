import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { SESSION_UNIQUE_EVENTS } from 'src/shared/constants';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services';
import { FindPlatformEventsService } from 'src/domains/events/events/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { FindUserNamesService } from 'src/domains/users/users/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import {
  RequireFeature,
  CurrentPlatform,
  RequirePlatformAction,
} from 'src/gateways/shared/decorators';
import { ApiFindPlatformEventsInput } from '../inputs/platform-events.input';
import {
  ApiPlatformEvent,
  ApiPlatformEventsResponse,
} from '../models/platform-event.model';
import { OperationAreaService } from '../utils/operation-area.service';
import { EventActorType, EventRecordType, PlatformAction } from '@academyos/enums';

type Audit = {
  account?: string | null;
  subject?: string | null;
  context?: string | null;
  changes?: { field: string; before?: string | null; after?: string | null }[];
  reason?: string | null;
  amountMinor?: number | null;
  currency?: string | null;
};

const text = (value: unknown): string | null =>
  typeof value === 'string' && value ? value : null;
const number = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

@Resolver()
export class PlatformEventsQuery {
  constructor(
    private readonly findPlatformEventsService: FindPlatformEventsService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly findUserNamesService: FindUserNamesService,
    private readonly operationAreaService: OperationAreaService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @RequireFeature('advanced_analytics')
  @Query(() => ApiPlatformEventsResponse, {
    name: 'platformEvents',
    description: 'سجل حركة المنصّة — الأحدث أولًا',
  })
  async platformEvents(
    @Args('input', { type: () => ApiFindPlatformEventsInput, nullable: true })
    input: ApiFindPlatformEventsInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformEventsResponse> {
    const platformId = String(platform._id);
    const result = await this.findPlatformEventsService.execute(
      platformId,
      input ?? {},
    );

    const idsOf = (kind: EventActorType) =>
      result.data
        .filter((row) => row.actor?.kind === kind && row.actor.id)
        .map((row) => String(row.actor!.id));

    const auditOf = (row: (typeof result.data)[number]): Audit | null =>
      row.recordType === EventRecordType.OPERATION
        ? (((row.payload ?? {}) as { audit?: Audit }).audit ?? null)
        : null;
    const audited = result.data
      .map((row) => auditOf(row)?.account ?? '')
      .filter(Boolean);

    const [students, staff] = await Promise.all([
      this.findPlatformAccountNamesService.execute(platformId, [
        ...idsOf(EventActorType.STUDENT),
        ...audited,
      ]),
      this.findUserNamesService.execute(idsOf(EventActorType.STAFF)),
    ]);

    const data: ApiPlatformEvent[] = result.data.map((row) => {
      const payload = row.payload ?? {};
      const context = row.context ?? {};
      const id = row.actor?.id ? String(row.actor.id) : null;
      const audit = auditOf(row);

      return {
        _id: String(row._id),
        recordType: row.recordType,
        type: row.type,
        actor: row.actor
          ? {
              kind: row.actor.kind,
              id,
              name: id ? (students.get(id) ?? staff.get(id) ?? null) : null,
            }
          : null,
        entity: row.entity ?? null,
        occurredAt: row.occurredAt,
        path: text(payload.path),
        source: text(context.source),
        device: text(context.device),
        value: number(payload.value),
        term: text(payload.term),
        amountMinor: number(payload.amountMinor) ?? number(audit?.amountMinor),
        currency: text(payload.currency) ?? text(audit?.currency),
        code: text(payload.code),
        ok: typeof payload.ok === 'boolean' ? payload.ok : null,
        operation:
          row.recordType === EventRecordType.OPERATION
            ? {
                area: this.operationAreaService.area(
                  row.type,
                  Array.isArray(payload.actions)
                    ? (payload.actions as string[])
                    : null,
                ),
                account: audit?.account
                  ? (students.get(audit.account) ?? null)
                  : null,
                subject: text(audit?.subject),
                context: text(audit?.context),
                changes: (audit?.changes ?? []).map((change) =>
                  this.operationAreaService.change(change),
                ),
                reason: text(audit?.reason),
                owner: id !== null && id === String(platform.owner),
                support: Boolean(payload.impersonator),
              }
            : null,
        repeat: SESSION_UNIQUE_EVENTS.has(row.type) && !row.countKey,
      };
    });

    return {
      success: true,
      message: 'تم جلب سجل الحركة',
      data,
      pagination: result.pagination,
    };
  }
}
