import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services';
import { FindOverviewActivityService } from 'src/domains/events/events/services';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services/resolve-platform-actions.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { FindUserNamesService } from 'src/domains/users/users/services';
import {
  CourseScoped,
  CurrentPlatform,
  CurrentPlatformAccess,
  CurrentUser,
} from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { OperationAreaService } from '../utils/operation-area.service';
import { ApiActivityEntry, ApiOverviewActivityInput, ApiOverviewActivityResponse } from '../models/overview-activity.model';
import { ApiActivityTab, BusinessEvents, PlatformAction } from '@academyos/enums';

const STUDENT_AREA: Record<string, string> = {
  [BusinessEvents.STUDENT_REGISTERED]: 'students',
  [BusinessEvents.ENROLLMENT_GRANTED]: 'students',
  [BusinessEvents.PROOF_SUBMITTED]: 'money',
  [BusinessEvents.ORDER_PAID]: 'money',
};
const COLLAPSE_MS = 30 * 60_000;

const text = (value: unknown): string | null =>
  typeof value === 'string' && value ? value : null;
const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

type Audit = {
  account?: string | null;
  subject?: string | null;
  context?: string | null;
  changes?: { field: string; before: string | null; after: string | null }[];
  reason?: string | null;
  amountMinor?: number | null;
  currency?: string | null;
};

@Resolver()
export class OverviewActivityQuery {
  constructor(
    private readonly findOverviewActivityService: FindOverviewActivityService,
    private readonly operationAreaService: OperationAreaService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly findUserNamesService: FindUserNamesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped('المقيّد بيشوف عملياته هو بس، ومن غير «حركة الطلاب»')
  @Query(() => ApiOverviewActivityResponse, {
    name: 'overviewActivity',
    description: 'سجلّ النشاط في الرئيسية — بصلاحيات المنادي',
  })
  async overviewActivity(
    @Args('input', { type: () => ApiOverviewActivityInput })
    input: ApiOverviewActivityInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiOverviewActivityResponse> {
    const platformId = String(platform._id);
    const limit = input.limit ?? 20;
    const students =
      !access.scope &&
      (access.isOwner ||
        access.actions.includes(PlatformAction.PLATFORM_STUDENTS_READ));
    const done = (
      entries: ApiActivityEntry[],
      hasMore: boolean,
    ): ApiOverviewActivityResponse => ({
      success: true,
      message: 'تم جلب سجلّ النشاط',
      entries,
      hasMore,
      students,
    });

    if (input.tab === ApiActivityTab.STUDENTS) {
      if (!students) return done([], false);
      const rows = await this.findOverviewActivityService.students(platformId, {
        before: input.before,
        limit: limit + 1,
      });
      const page = rows.slice(0, limit);
      const names = await this.findPlatformAccountNamesService.execute(
        platformId,
        page
          .map((row) => (row.actor?.id ? String(row.actor.id) : null))
          .filter((id): id is string => Boolean(id)),
      );
      return done(
        page.map((row) => {
          const payload = (row.payload ?? {}) as Record<string, unknown>;
          return this.entry(
            String(row._id),
            row.type,
            STUDENT_AREA[row.type] ?? 'content',
            row.occurredAt,
            {
              actor: {
                name: row.actor?.id
                  ? (names.get(String(row.actor.id)) ?? null)
                  : null,
                owner: false,
              },
              amountMinor: num(payload.amountMinor),
              currency: text(payload.currency),
            },
          );
        }),
        rows.length > limit,
      );
    }

    const viewer = access.isOwner
      ? ({ owner: true } as const)
      : {
          owner: false as const,
          user: String(user._id),
          actions: access.actions,
          scoped: Boolean(access.scope),
        };
    const rows = await this.findOverviewActivityService.team(
      platformId,
      viewer,
      { before: input.before, limit: limit * 3 + 1 },
    );

    const collapsed: { row: (typeof rows)[number]; count: number }[] = [];
    for (const row of rows) {
      const last = collapsed[collapsed.length - 1];
      const payload = (row.payload ?? {}) as Record<string, unknown>;
      const plain = !payload.audit;
      if (
        last &&
        plain &&
        !(last.row.payload as Record<string, unknown> | null)?.audit &&
        last.row.type === row.type &&
        String(last.row.actor?.id) === String(row.actor?.id) &&
        last.row.occurredAt.getTime() - row.occurredAt.getTime() < COLLAPSE_MS
      ) {
        last.count += 1;
        continue;
      }
      collapsed.push({ row, count: 1 });
    }
    const page = collapsed.slice(0, limit);

    const audits = page.map(
      ({ row }) => ((row.payload ?? {}) as { audit?: Audit }).audit ?? null,
    );
    const [staff, accounts] = await Promise.all([
      this.findUserNamesService.execute(
        page.map(({ row }) => String(row.actor?.id ?? '')).filter(Boolean),
      ),
      this.findPlatformAccountNamesService.execute(
        platformId,
        audits.map((audit) => audit?.account ?? '').filter(Boolean),
      ),
    ]);
    const owner = String(platform.owner);

    return done(
      page.map(({ row, count }, index) => {
        const payload = (row.payload ?? {}) as {
          actions?: string[];
          impersonator?: unknown;
        };
        const audit = audits[index];
        const actorId = row.actor?.id ? String(row.actor.id) : null;
        return this.entry(
          String(row._id),
          row.type,
          this.operationAreaService.area(row.type, payload.actions),
          row.occurredAt,
          {
            count,
            actor: {
              name: actorId ? (staff.get(actorId) ?? null) : null,
              owner: actorId === owner,
            },
            account: audit?.account
              ? (accounts.get(audit.account) ?? null)
              : null,
            subject: audit?.subject ?? null,
            context: audit?.context ?? null,
            changes: (audit?.changes ?? []).map((change) =>
              this.operationAreaService.change(change),
            ),
            reason: audit?.reason ?? null,
            amountMinor: num(audit?.amountMinor),
            currency: text(audit?.currency),
            support: Boolean(payload.impersonator),
          },
        );
      }),
      collapsed.length > limit || rows.length > limit * 3,
    );
  }

  private entry(
    _id: string,
    type: string,
    area: string,
    occurredAt: Date,
    rest: Partial<
      Omit<ApiActivityEntry, '_id' | 'type' | 'area' | 'occurredAt'>
    > & { actor: ApiActivityEntry['actor'] },
  ): ApiActivityEntry {
    return {
      _id,
      type,
      area,
      occurredAt,
      count: rest.count ?? 1,
      actor: rest.actor,
      account: rest.account ?? null,
      subject: rest.subject ?? null,
      context: rest.context ?? null,
      changes: rest.changes ?? [],
      reason: rest.reason ?? null,
      amountMinor: rest.amountMinor ?? null,
      currency: rest.currency ?? null,
      support: rest.support ?? false,
    };
  }
}
