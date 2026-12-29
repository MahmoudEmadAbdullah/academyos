import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services/resolve-platform-actions.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { TuitionCashCloseDocument } from 'src/domains/tuition/tuition/schemas/tuition-cash-close.schema';
import { TuitionPaymentDocument } from 'src/domains/tuition/tuition/schemas/tuition-payment.schema';
import { TuitionCashService } from 'src/domains/tuition/tuition/services';
import { CurrentPlatform, CurrentPlatformAccess, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  ApiCloseTuitionCashInput,
  ApiTuitionCashClose,
  ApiTuitionCashCloseResponse,
  ApiTuitionCashClosesInput,
  ApiTuitionCashClosesResponse,
  ApiTuitionDrawerResponse,
} from './tuition-cash.models';
import { PAYMENT_REFS, toApiPayment } from './tuition.resolver';
import { PlatformAction, TuitionCashCloseStatus } from '@academyos/enums';

type Named = { _id?: unknown; fullname?: string } | null | undefined;
type StudentRef = { _id?: unknown; displayName?: string | null; studentCode?: string | null; account?: { fullname?: string } | null } | null;

const studentName = (value: unknown) => {
  const student = value as StudentRef;
  return student?.displayName || student?.account?.fullname || '—';
};

const isManager = (access: ResolvedPlatformAccess) => access.isOwner || access.actions.includes(PlatformAction.PLATFORM_TUITION_MANAGE);

const toApiClose = (row: TuitionCashCloseDocument, viewer: { userId: string; manager: boolean; owner: boolean }): ApiTuitionCashClose => {
  const collector = row.collector as unknown as Named;
  const collectorId = String(collector?._id ?? row.collector);
  return {
    _id: String(row._id),
    closeNo: row.closeNo ?? 0,
    status: row.status,
    collectorId,
    collector: collector?.fullname ?? '—',
    currency: row.currency,
    from: row.from,
    to: row.to,
    receipts: row.receipts,
    reversed: row.reversed,
    expectedMinor: row.expectedMinor,
    countedMinor: row.countedMinor,
    diffMinor: row.diffMinor,
    denominations: row.denominations?.length ? row.denominations.map((d) => ({ valueMinor: d.valueMinor, count: d.count })) : null,
    note: row.note,
    confirmedAt: row.confirmedAt,
    confirmedBy: (row.confirmedBy as unknown as Named)?.fullname ?? null,
    confirmNote: row.confirmNote,
    reopenedAt: row.reopenedAt,
    reopenedBy: (row.reopenedBy as unknown as Named)?.fullname ?? null,
    reopenReason: row.reopenReason,
    actionable: viewer.manager && row.status === TuitionCashCloseStatus.SUBMITTED && (viewer.owner || collectorId !== viewer.userId),
  };
};

@Resolver()
export class TuitionCashResolver {
  constructor(
    private readonly tuitionCashService: TuitionCashService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Query(() => ApiTuitionDrawerResponse, { name: 'tuitionCashDrawer', description: 'درجي — الإيصالات اللي حصّلتها ولسه مااتقفلتش' })
  async tuitionCashDrawer(@CurrentPlatform() platform: PlatformDocument, @CurrentUser('_id') userId: string): Promise<ApiTuitionDrawerResponse> {
    const [drawer, currency] = await Promise.all([this.tuitionCashService.drawer(String(platform._id), String(userId)), this.resolvePlatformCurrencyService.execute(platform)]);
    return {
      success: true,
      message: 'تم جلب الخزنة',
      currency: drawer.currency ?? currency,
      receipts: drawer.receipts,
      reversed: drawer.reversed,
      expectedMinor: drawer.expectedMinor,
      from: drawer.from,
      to: drawer.to,
      payments: drawer.payments.map((row) => {
        const student = row.student as unknown as StudentRef;
        return {
          _id: String(row._id),
          receiptNo: row.receiptNo,
          amountMinor: row.amountMinor,
          createdAt: row.createdAt!,
          reversedAt: row.reversedAt,
          student: student?._id ? String(student._id) : null,
          studentName: studentName(student),
          studentCode: student?.studentCode ?? null,
        };
      }),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Mutation(() => ApiTuitionCashCloseResponse, { name: 'closeTuitionCash', description: 'تقفيل درجي — المبلغ المعدود جنب المتوقّع' })
  async closeTuitionCash(
    @Args('input') input: ApiCloseTuitionCashInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiTuitionCashCloseResponse> {
    const platformId = String(platform._id);
    const close = await this.tuitionCashService.close(platformId, String(userId), input);
    return this.details(platformId, String(close._id), String(userId), access, 'تم تقفيل الخزنة');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Query(() => ApiTuitionCashClosesResponse, { name: 'tuitionCashCloses', description: 'تقفيلات الخزنة — المدير الكل، والموظّف تقفيلاته' })
  async tuitionCashCloses(
    @Args('input', { type: () => ApiTuitionCashClosesInput, nullable: true }) input: ApiTuitionCashClosesInput | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiTuitionCashClosesResponse> {
    const platformId = String(platform._id);
    const manager = isManager(access);
    const collector = manager ? (input?.collector ?? null) : String(userId);
    const [rows, overview, openDrawers, currency] = await Promise.all([
      this.tuitionCashService.list(platformId, { status: input?.status ?? null, collector, month: input?.month ?? null }),
      manager ? this.tuitionCashService.overview(platformId) : null,
      manager ? this.tuitionCashService.openDrawers(platformId) : [],
      this.resolvePlatformCurrencyService.execute(platform),
    ]);
    const viewer = { userId: String(userId), manager, owner: access.isOwner };
    return { success: true, message: 'تم جلب التقفيلات', currency, manager, overview, openDrawers, closes: rows.map((row) => toApiClose(row, viewer)) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Query(() => ApiTuitionCashCloseResponse, { name: 'tuitionCashClose', description: 'تقفيلة بإيصالاتها' })
  tuitionCashClose(
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiTuitionCashCloseResponse> {
    return this.details(String(platform._id), id, String(userId), access, 'تم جلب التقفيلة');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiTuitionCashCloseResponse, { name: 'confirmTuitionCashClose', description: 'المدير استلم فلوس التقفيلة — نهائي' })
  async confirmTuitionCashClose(
    @Args('id', { type: () => ID }) id: string,
    @Args('note', { type: () => String, nullable: true }) note: string | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiTuitionCashCloseResponse> {
    const platformId = String(platform._id);
    await this.tuitionCashService.confirm(platformId, String(userId), id, note, access.isOwner);
    return this.details(platformId, id, String(userId), access, 'تم تأكيد استلام التقفيلة');
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => BaseResponse, { name: 'reopenTuitionCashClose', description: 'إعادة فتح تقفيلة لم تُؤكَّد — إيصالاتها بترجع لدرج صاحبها' })
  async reopenTuitionCashClose(
    @Args('id', { type: () => ID }) id: string,
    @Args('reason') reason: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    await this.tuitionCashService.reopen(String(platform._id), String(userId), id, reason);
    return { success: true, message: 'تمت إعادة فتح التقفيلة، وعادت إيصالاتها إلى الخزنة' };
  }

  private async details(platformId: string, id: string, userId: string, access: ResolvedPlatformAccess, message: string): Promise<ApiTuitionCashCloseResponse> {
    const manager = isManager(access);
    const { close, payments } = await this.tuitionCashService.get(platformId, id, manager ? null : userId);
    await Promise.all(payments.map((row: TuitionPaymentDocument) => row.populate(PAYMENT_REFS)));
    return {
      success: true,
      message,
      close: toApiClose(close, { userId, manager, owner: access.isOwner }),
      payments: payments.map(toApiPayment),
      studentNames: payments.map((row) => studentName(row.student)),
    };
  }
}
