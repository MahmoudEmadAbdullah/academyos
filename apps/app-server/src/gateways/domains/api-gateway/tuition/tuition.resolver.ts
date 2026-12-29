import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { EnsureStudentCodesService } from 'src/domains/exams/paper/services/ensure-student-codes.service';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import {
  AdjustTuitionService,
  CollectTuitionService,
  FindTuitionStudentService,
  ManageTuitionPricesService,
  SyncSubscriptionAccessService,
} from 'src/domains/tuition/tuition/services';
import { TuitionChargeDocument } from 'src/domains/tuition/tuition/schemas/tuition-charge.schema';
import { TuitionPaymentDocument } from 'src/domains/tuition/tuition/schemas/tuition-payment.schema';
import { TuitionPriceDocument } from 'src/domains/tuition/tuition/schemas/tuition-price.schema';
import { chargeRemaining, chargeState } from 'src/domains/tuition/tuition/utils/tuition.util';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import {
  ApiCollectTuitionInput,
  ApiCollectTuitionResponse,
  ApiTuitionCharge,
  ApiTuitionPayment,
  ApiTuitionPriceInput,
  ApiTuitionPriceResponse,
  ApiTuitionPricesResponse,
  ApiTuitionRef,
  ApiTuitionSearchResponse,
  ApiTuitionStudentResponse,
} from './tuition.models';
import { PlatformAction } from '@academyos/enums';

type Ref = { _id: unknown; title?: string; name?: string; fullname?: string; startsAt?: Date } | null | undefined;
const ref = (value: unknown): ApiTuitionRef | null => {
  const row = value as Ref;
  const name = row?.title ?? row?.name;
  return row && name ? { _id: String(row._id), name } : null;
};

const toApiPrice = (row: TuitionPriceDocument) => ({
  _id: String(row._id),
  course: ref(row.course),
  group: ref(row.group),
  kind: row.kind,
  amountMinor: row.amountMinor,
});

export const toApiCharge = (row: TuitionChargeDocument): ApiTuitionCharge => ({
  _id: String(row._id),
  kind: row.kind,
  label: row.label ?? null,
  subscription: row.subscription ? String((row.subscription as unknown as { _id?: unknown })?._id ?? row.subscription) : null,
  dueOn: row.dueOn ?? null,
  month: row.month ?? null,
  sessionAt: (row.session as unknown as Ref)?.startsAt ?? null,
  course: ref(row.course),
  group: ref(row.group),
  amountMinor: row.amountMinor,
  discountMinor: row.discountMinor,
  discountReason: row.discountReason ?? null,
  paidMinor: row.paidMinor,
  remainingMinor: chargeRemaining(row),
  state: chargeState(row),
  joinedOn: row.joinedOn ?? null,
  currency: row.currency,
});

export const toApiPayment = (row: TuitionPaymentDocument): ApiTuitionPayment => ({
  _id: String(row._id),
  receiptNo: row.receiptNo,
  amountMinor: row.amountMinor,
  currency: row.currency,
  createdAt: row.createdAt!,
  collectedBy: (row.collectedBy as unknown as Ref)?.fullname ?? null,
  closed: Boolean(row.cashClose),
  lines: row.allocations.map((line) => {
    const charge = line.charge as unknown as (TuitionChargeDocument & { _id: unknown }) | null;
    const course = ref(charge?.course)?.name ?? charge?.label ?? '—';
    const group = ref(charge?.group)?.name;
    return {
      charge: String(charge?._id ?? line.charge),
      label: group ? `${course} — ${group}` : course,
      month: charge?.month ?? null,
      sessionAt: (charge?.session as unknown as Ref)?.startsAt ?? null,
      amountMinor: line.amountMinor,
    };
  }),
  reversedAt: row.reversedAt ?? null,
  reverseReason: row.reverseReason ?? null,
});

export const PAYMENT_REFS = [
  { path: 'collectedBy', select: 'fullname' },
  {
    path: 'allocations.charge',
    select: 'course group month session label',
    populate: [
      { path: 'course', select: 'title' },
      { path: 'group', select: 'name' },
      { path: 'session', select: 'startsAt' },
    ],
  },
];

@Resolver()
export class TuitionResolver {
  constructor(
    private readonly manageTuitionPricesService: ManageTuitionPricesService,
    private readonly findTuitionStudentService: FindTuitionStudentService,
    private readonly collectTuitionService: CollectTuitionService,
    private readonly adjustTuitionService: AdjustTuitionService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
    private readonly ensureStudentCodesService: EnsureStudentCodesService,
    private readonly syncSubscriptionAccessService: SyncSubscriptionAccessService,
  ) {}

  private async syncAccess(platformId: string, student: unknown): Promise<void> {
    await this.syncSubscriptionAccessService.student(platformId, String(student)).catch(() => undefined);
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Query(() => ApiTuitionPricesResponse, { name: 'tuitionPrices', description: 'أسعار السنتر — سعر كل كورس، وسعر مجموعة بعينها لو مختلف' })
  async tuitionPrices(@CurrentPlatform() platform: PlatformDocument): Promise<ApiTuitionPricesResponse> {
    const [rows, currency] = await Promise.all([
      this.manageTuitionPricesService.list(String(platform._id)).then((list) =>
        Promise.all(list.map((row) => row.populate([{ path: 'course', select: 'title' }, { path: 'group', select: 'name' }]))),
      ),
      this.resolvePlatformCurrencyService.execute(platform),
    ]);
    return { success: true, message: 'تم جلب الأسعار', currency, prices: rows.map(toApiPrice) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiTuitionPriceResponse, { name: 'saveTuitionPrice', description: 'سعر كورس (أو مجموعة بعينها) — شهري أو بالحصّة' })
  async saveTuitionPrice(
    @Args('input') input: ApiTuitionPriceInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTuitionPriceResponse> {
    const row = await this.manageTuitionPricesService.save(String(platform._id), String(userId), input);
    await row.populate([{ path: 'course', select: 'title' }, { path: 'group', select: 'name' }]);
    return { success: true, message: 'تم حفظ السعر', price: toApiPrice(row) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => BaseResponse, { name: 'deleteTuitionPrice', description: 'حذف سعر — المطلوبات اللي اتعملت فاضلة بنسختها' })
  async deleteTuitionPrice(@Args('id', { type: () => ID }) id: string, @CurrentPlatform() platform: PlatformDocument): Promise<BaseResponse> {
    await this.manageTuitionPricesService.remove(String(platform._id), id);
    return { success: true, message: 'تم حذف السعر' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Query(() => ApiTuitionSearchResponse, { name: 'tuitionSearch', description: 'بحث الاستقبال — رقم الطالب بالظبط، أو الاسم والتليفون (١٠ نتايج)' })
  async tuitionSearch(@Args('search') search: string, @CurrentPlatform() platform: PlatformDocument): Promise<ApiTuitionSearchResponse> {
    return { success: true, message: 'تم البحث', students: await this.findTuitionStudentService.search(String(platform._id), search) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Query(() => ApiTuitionStudentResponse, { name: 'tuitionStudent', description: 'بطاقة الطالب في الاستقبال: مطلوباته المفتوحة ومطلوبات الشهر وإيصالاته الأخيرة' })
  async tuitionStudent(@Args('student', { type: () => ID }) student: string, @CurrentPlatform() platform: PlatformDocument): Promise<ApiTuitionStudentResponse> {
    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    const view = await this.ensureStudentCodesService
      .execute(String(platform._id), [student])
      .then(() => this.findTuitionStudentService.execute(String(platform._id), student, currency));
    await Promise.all(view.payments.map((row) => row.populate(PAYMENT_REFS)));
    const account = view.account as unknown as {
      _id: unknown;
      displayName?: string | null;
      studentCode?: string | null;
      phone?: string | null;
      groups?: unknown[];
      guardian?: { name?: string | null; phone?: string | null } | null;
      account?: { fullname?: string } | null;
    };
    const charges = view.charges.map(toApiCharge);
    return {
      success: true,
      message: 'تم جلب الطالب',
      month: view.month,
      currency,
      student: {
        _id: String(account._id),
        name: account.displayName || account.account?.fullname || '—',
        code: account.studentCode ?? null,
        phone: account.phone ?? null,
        groups: (account.groups ?? []).map(ref).filter((row): row is ApiTuitionRef => Boolean(row)),
        guardianName: account.guardian?.name ?? null,
        guardianPhone: account.guardian?.phone ?? null,
      },
      charges,
      dueMinor: charges.filter((row) => row.state !== 'decision').reduce((sum, row) => sum + row.remainingMinor, 0),
      payments: view.payments.map(toApiPayment),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Mutation(() => ApiCollectTuitionResponse, { name: 'collectTuition', description: 'تحصيل في الاستقبال — إيصال برقم مسلسل لمطلوب أو أكتر' })
  async collectTuition(
    @Args('input') input: ApiCollectTuitionInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiCollectTuitionResponse> {
    const payment = await this.collectTuitionService.execute(String(platform._id), String(userId), input);
    await this.syncAccess(String(platform._id), payment.student);
    await payment.populate(PAYMENT_REFS);
    return { success: true, message: `تم التحصيل — إيصال رقم ${payment.receiptNo}`, payment: toApiPayment(payment) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => BaseResponse, { name: 'setTuitionDiscount', description: 'خصم على مطلوب بسبب — وقرار «انضمّ في نصّ الشهر» (صفر = السعر كاملًا)' })
  async setTuitionDiscount(
    @Args('charge', { type: () => ID }) charge: string,
    @Args('discountMinor', { type: () => Int }) discountMinor: number,
    @Args('reason', { type: () => String, nullable: true }) reason: string | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    const saved = await this.adjustTuitionService.setDiscount(String(platform._id), String(userId), charge, discountMinor, reason ?? null);
    await this.syncAccess(String(platform._id), saved.student);
    return { success: true, message: 'تم الحفظ' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => BaseResponse, { name: 'reverseTuitionPayment', description: 'إلغاء إيصال بسبب — بيفضل ظاهر ملغى، والمطلوب بيرجع زي ما كان' })
  async reverseTuitionPayment(
    @Args('payment', { type: () => ID }) payment: string,
    @Args('reason') reason: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<BaseResponse> {
    const reversed = await this.adjustTuitionService.reverse(String(platform._id), String(userId), payment, reason);
    await this.syncAccess(String(platform._id), reversed.student);
    return { success: true, message: 'تم إلغاء الإيصال' };
  }
}
