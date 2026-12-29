import { ForbiddenException, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services/resolve-platform-actions.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import {
  EnsureTuitionChargesService,
  FindStudentSubscriptionsService,
  ManageStudentSubscriptionsService,
  SubscriptionPlansService,
  SyncSubscriptionAccessService,
  TuitionSettingsService,
  type SubscriptionRow,
} from 'src/domains/tuition/tuition/services';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentPlatform, CurrentPlatformAccess, CurrentStudent, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import {
  ApiCreateStudentSubscriptionInput,
  ApiFreezeSubscriptionInput,
  ApiMySubscriptionsResponse,
  ApiPlatformSubscriptionsInput,
  ApiPlatformSubscriptionsResponse,
  ApiStudentSubscription,
  ApiStudentSubscriptionResponse,
  ApiStudentSubscriptionsResponse,
  ApiSubscriptionPlansResponse,
  ApiTuitionSettingsInput,
  ApiTuitionSettingsResponse,
  ApiUpdateStudentSubscriptionInput,
} from './student-subscriptions.models';
import { toApiCharge } from './tuition.resolver';
import { PlatformAction, StudentSubscriptionBilling } from '@academyos/enums';

const PAGE_SIZE = 50;
const DAY_MS = 86_400_000;
const canManage = (access: ResolvedPlatformAccess) => access.isOwner || access.actions.includes(PlatformAction.PLATFORM_TUITION_MANAGE);

const toApi = (row: SubscriptionRow): ApiStudentSubscription => ({
  _id: row.id,
  kind: row.kind,
  billing: row.billing,
  student: row.student,
  studentName: row.studentName,
  studentCode: row.studentCode,
  title: row.title,
  scope: row.scope,
  courses: row.courses,
  group: row.group,
  priceMinor: row.priceMinor,
  discountPercent: row.discountPercent,
  discountReason: row.discountReason,
  installments: row.installments,
  startsAt: row.startsAt,
  endsOn: row.endsOn,
  accessUntil: row.accessUntil,
  paidUntil: row.paidUntil,
  state: row.state,
  freezes: row.freezes,
  cancelledAt: row.cancelledAt,
  cancelReason: row.cancelReason,
  note: row.note,
  currency: row.currency,
  dueMinor: row.dueMinor,
  charges: row.charges.map(toApiCharge),
  order: row.order,
  createdAt: row.createdAt,
});

const expiring = (row: SubscriptionRow, now: Date) =>
  ['active', 'grace'].includes(row.state) && row.accessUntil !== null && row.accessUntil.getTime() - now.getTime() <= 7 * DAY_MS;

@Resolver()
export class StudentSubscriptionsResolver {
  constructor(
    private readonly findService: FindStudentSubscriptionsService,
    private readonly manageService: ManageStudentSubscriptionsService,
    private readonly settingsService: TuitionSettingsService,
    private readonly syncService: SyncSubscriptionAccessService,
    private readonly plansService: SubscriptionPlansService,
    private readonly ensureTuitionChargesService: EnsureTuitionChargesService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Query(() => ApiTuitionSettingsResponse, { name: 'tuitionSettings', description: 'ربط الوصول بالدفع ومهلة السماح وسياسة «بالحصّة»' })
  async tuitionSettings(@CurrentPlatform() platform: PlatformDocument): Promise<ApiTuitionSettingsResponse> {
    return { success: true, message: 'تم جلب الإعداد', settings: await this.settingsService.get(String(platform._id)) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiTuitionSettingsResponse, { name: 'saveTuitionSettings', description: 'حفظ الإعداد — تغييره بيعيد حساب وصول طلاب السنتر كلهم' })
  async saveTuitionSettings(
    @Args('input') input: ApiTuitionSettingsInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiTuitionSettingsResponse> {
    const platformId = String(platform._id);
    const { before, after } = await this.settingsService.save(platformId, String(userId), {
      linkAccess: input.linkAccess ?? undefined,
      graceDays: input.graceDays ?? undefined,
      sessionAccess: input.sessionAccess ?? undefined,
    });
    const changed = before.linkAccess !== after.linkAccess || before.graceDays !== after.graceDays || before.sessionAccess !== after.sessionAccess;
    if (changed) {
      const currency = await this.resolvePlatformCurrencyService.execute(platform);
      await this.syncService.platform(platformId, currency);
      if (before.graceDays !== after.graceDays) {
        for (const row of await this.findService.forPlatform(platformId)) {
          if (row.kind === 'custom' && !row.cancelledAt) await this.syncService.subscription(platformId, row.id);
        }
      }
    }
    return { success: true, message: 'تم حفظ الإعداد', settings: after };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT, PlatformAction.PLATFORM_TUITION_MANAGE)
  @Query(() => ApiStudentSubscriptionsResponse, { name: 'studentSubscriptions', description: 'اشتراكات طالب بكشف حساب كل واحد — ملف الطالب والاستقبال' })
  async studentSubscriptions(@Args('student', { type: () => ID }) student: string, @CurrentPlatform() platform: PlatformDocument): Promise<ApiStudentSubscriptionsResponse> {
    const platformId = String(platform._id);
    const [currency, settings] = await Promise.all([this.resolvePlatformCurrencyService.execute(platform), this.settingsService.get(platformId)]);
    if (currency) {
      await this.ensureTuitionChargesService.forStudent(platformId, student, currency).catch(() => undefined);
      await this.syncService.student(platformId, student).catch(() => undefined);
    }
    const rows = await this.findService.forStudent(platformId, student);
    return { success: true, message: 'تم جلب الاشتراكات', subscriptions: rows.map(toApi), currency, graceDays: settings.graceDays };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT, PlatformAction.PLATFORM_TUITION_MANAGE)
  @Query(() => ApiPlatformSubscriptionsResponse, { name: 'platformSubscriptions', description: 'كل اشتراكات المنصّة بحالتها — «الطلاب ← الاشتراكات»' })
  async platformSubscriptions(
    @Args('input', { type: () => ApiPlatformSubscriptionsInput, nullable: true }) input: ApiPlatformSubscriptionsInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPlatformSubscriptionsResponse> {
    const now = new Date();
    const [all, currency] = await Promise.all([this.findService.forPlatform(String(platform._id), now), this.resolvePlatformCurrencyService.execute(platform)]);
    const live = all.filter((row) => !['ended', 'cancelled'].includes(row.state));
    const counts = {
      total: live.length,
      active: live.filter((row) => ['active', 'grace', 'scheduled'].includes(row.state)).length,
      overdue: live.filter((row) => row.state === 'overdue').length,
      frozen: live.filter((row) => row.state === 'frozen').length,
      expiring: live.filter((row) => expiring(row, now)).length,
    };
    const state = input?.state ?? null;
    const term = (input?.search ?? '').trim().toLowerCase();
    const filtered = all
      .filter((row) => {
        if (state === 'expiring') return expiring(row, now);
        if (state === 'active') return ['active', 'grace', 'scheduled'].includes(row.state);
        if (state === 'ended') return ['ended', 'cancelled'].includes(row.state);
        if (state) return row.state === state;
        return !['ended', 'cancelled'].includes(row.state);
      })
      .filter((row) => !input?.kind || (input.kind === 'online' ? ['online', 'grant'].includes(row.kind) : row.kind === input.kind))
      .filter((row) => !term || [row.studentName, row.studentCode ?? '', row.title, row.group?.name ?? ''].some((value) => value.toLowerCase().includes(term)))
      .sort((a, b) => Number(b.state === 'overdue') - Number(a.state === 'overdue') || (a.accessUntil?.getTime() ?? Infinity) - (b.accessUntil?.getTime() ?? Infinity));
    const page = Math.max(1, input?.page ?? 1);
    return {
      success: true,
      message: 'تم جلب الاشتراكات',
      subscriptions: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(toApi),
      counts,
      totalFiltered: filtered.length,
      currency,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Query(() => ApiSubscriptionPlansResponse, { name: 'subscriptionPlans', description: '«خطط الاشتراك» — عروض الموقع وأسعار السنتر بعدّاد المشتركين' })
  async subscriptionPlans(@CurrentPlatform() platform: PlatformDocument): Promise<ApiSubscriptionPlansResponse> {
    const [plans, currency] = await Promise.all([this.plansService.execute(String(platform._id)), this.resolvePlatformCurrencyService.execute(platform)]);
    return {
      success: true,
      message: 'تم جلب الخطط',
      graceDays: plans.graceDays,
      currency,
      sitePlans: plans.sitePlans.map(({ id, ...row }) => ({ _id: id, ...row })),
      centerPlans: plans.centerPlans.map(({ id, ...row }) => ({ _id: id, ...row })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT, PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiStudentSubscriptionResponse, { name: 'createStudentSubscription', description: 'اشتراك جديد لطالب أو أكتر — مجموعة، أو كورسات بسعر ومدّة' })
  async createStudentSubscription(
    @Args('input') input: ApiCreateStudentSubscriptionInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiStudentSubscriptionResponse> {
    if (!canManage(access) && (input.billing !== StudentSubscriptionBilling.GROUP || (input.discountPercent ?? 0) > 0)) {
      throw new ForbiddenException('هذا الإجراء لإدارة الرسوم فقط');
    }
    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    if (!currency) throw new ForbiddenException('يُرجى تحديد عملة المنصّة أولًا');
    const rows = await this.manageService.create(String(platform._id), String(userId), currency, input);
    return { success: true, message: rows.length > 1 ? `تم إنشاء ${rows.length} اشتراكات` : 'تم إنشاء الاشتراك', ids: rows.map((row) => String(row._id)) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiStudentSubscriptionResponse, { name: 'updateStudentSubscription', description: 'تعديل العنوان والسعر الشهري والخصم وتاريخ الانتهاء — من المطلوب القادم' })
  async updateStudentSubscription(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: ApiUpdateStudentSubscriptionInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiStudentSubscriptionResponse> {
    const { setEndsOn, endsOn, ...rest } = input;
    const row = await this.manageService.update(String(platform._id), String(userId), id, { ...rest, ...(setEndsOn ? { endsOn: endsOn ?? null } : {}) });
    return { success: true, message: 'تم حفظ الاشتراك', ids: [String(row._id)] };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiStudentSubscriptionResponse, { name: 'freezeStudentSubscription', description: 'تجميد شهور بسبب — لا مطلوبات فيها والوصول مقفول لحد آخرها' })
  async freezeStudentSubscription(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: ApiFreezeSubscriptionInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiStudentSubscriptionResponse> {
    const row = await this.manageService.freeze(String(platform._id), String(userId), id, input);
    return { success: true, message: 'تم تجميد الاشتراك', ids: [String(row._id)] };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiStudentSubscriptionResponse, { name: 'unfreezeStudentSubscription', description: 'فكّ التجميد الحالي أو القادم' })
  async unfreezeStudentSubscription(
    @Args('id', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiStudentSubscriptionResponse> {
    const row = await this.manageService.unfreeze(String(platform._id), String(userId), id);
    return { success: true, message: 'تم فكّ التجميد', ids: [String(row._id)] };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Mutation(() => ApiStudentSubscriptionResponse, { name: 'cancelStudentSubscription', description: 'إلغاء من الآن بسبب — المطلوبات القادمة تُعفى، والمدفوع فاضل لحد آخره' })
  async cancelStudentSubscription(
    @Args('id', { type: () => ID }) id: string,
    @Args('reason') reason: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiStudentSubscriptionResponse> {
    const row = await this.manageService.cancel(String(platform._id), String(userId), id, reason);
    return { success: true, message: 'تم إلغاء الاشتراك', ids: [String(row._id)] };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiMySubscriptionsResponse, { name: 'myStudentSubscriptions', description: 'اشتراكاتي في «حسابي» — الساري والمتأخّر وما انتهى قريبًا' })
  async myStudentSubscriptions(@Args('host') _host: string, @CurrentStudent() student: StudentContext): Promise<ApiMySubscriptionsResponse> {
    const rows = await this.findService.forStudent(student.platform, student.platformAccount);
    return {
      success: true,
      message: 'تم جلب الاشتراكات',
      subscriptions: rows
        .filter((row) => row.state !== 'cancelled')
        .map((row) => ({
          _id: row.id,
          kind: row.kind,
          title: row.title,
          state: row.state,
          accessUntil: row.accessUntil,
          dueMinor: row.dueMinor,
          currency: row.currency,
          renewCourse: row.kind === 'online' && row.accessUntil ? (row.courses[0]?.slug ?? null) : null,
        })),
    };
  }
}
