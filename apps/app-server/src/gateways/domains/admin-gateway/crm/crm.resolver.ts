import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Types } from 'mongoose';
import {
  CrmActivitiesService,
  CrmAssignmentService,
  CrmDealsService,
  CrmMyDayService,
  CrmReportService,
  CrmTasksService,
  CrmTeamService,
  FindCrmContactService,
  FindCrmContactsService,
  ManageCrmContactService,
} from 'src/domains/crm/admin-crm/services';
import { toCrmActor } from 'src/domains/crm/admin-crm/utils/crm-actor.util';
import type { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { CurrentAdmin, CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import {
  AdminCrmAssignInput,
  AdminCrmAssignResponse,
  AdminCrmCandidatesResponse,
  AdminCrmContactDetailResponse,
  AdminCrmContactsInput,
  AdminCrmContactsResponse,
  AdminCrmCreateContactInput,
  AdminCrmCreateDealInput,
  AdminCrmCreateTaskInput,
  AdminCrmIdResponse,
  AdminCrmLogActivityInput,
  AdminCrmLoseDealInput,
  AdminCrmMyDayResponse,
  AdminCrmPipelineInput,
  AdminCrmPipelineResponse,
  AdminCrmReportInput,
  AdminCrmReportResponse,
  AdminCrmSaveDealInput,
  AdminCrmSaveRepInput,
  AdminCrmTeamResponse,
  AdminCrmUpdateContactInput,
} from './crm.models';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class AdminCrmResolver {
  constructor(
    private readonly myDayService: CrmMyDayService,
    private readonly contactsService: FindCrmContactsService,
    private readonly contactService: FindCrmContactService,
    private readonly manageService: ManageCrmContactService,
    private readonly assignmentService: CrmAssignmentService,
    private readonly activitiesService: CrmActivitiesService,
    private readonly tasksService: CrmTasksService,
    private readonly dealsService: CrmDealsService,
    private readonly teamService: CrmTeamService,
    private readonly reportService: CrmReportService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_READ)
  @Query(() => AdminCrmMyDayResponse, { name: 'crmMyDay', description: 'مين أكلّم دلوقتي: المستنّي، مهام النهارده، التجارب اللي بتخلص، واللي محدّش كلّمه' })
  async crmMyDay(@CurrentUser('_id') userId: string, @CurrentAdmin() admin: ResolvedAdminScopes): Promise<AdminCrmMyDayResponse> {
    return { success: true, message: 'تم جلب اليوم', data: await this.myDayService.execute(toCrmActor(String(userId), admin)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_READ)
  @Query(() => AdminCrmContactsResponse, { name: 'crmContacts', description: 'العملاء بتبويباتهم وعدّاداتها — المندوب بيشوف عملاءه والحوض' })
  async crmContacts(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input', { type: () => AdminCrmContactsInput, nullable: true }) input: AdminCrmContactsInput | null,
  ): Promise<AdminCrmContactsResponse> {
    return { success: true, message: 'تم جلب العملاء', data: await this.contactsService.execute(toCrmActor(String(userId), admin), input ?? {}) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_READ)
  @Query(() => AdminCrmContactDetailResponse, { name: 'crmContact', description: 'كارت العميل: منصّاته واشتراكاته ودفعاته والخطّ الزمني والمهام والصفقات' })
  async crmContact(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<AdminCrmContactDetailResponse> {
    return { success: true, message: 'تم جلب العميل', data: await this.contactService.execute(toCrmActor(String(userId), admin), id) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_READ)
  @Query(() => AdminCrmPipelineResponse, { name: 'crmPipeline', description: 'الصفقات المفتوحة بمراحلها، بمجموع كل مرحلة ومرجّحها' })
  async crmPipeline(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input', { type: () => AdminCrmPipelineInput, nullable: true }) input: AdminCrmPipelineInput | null,
  ): Promise<AdminCrmPipelineResponse> {
    return { success: true, message: 'تم جلب المسار', data: await this.dealsService.pipeline(toCrmActor(String(userId), admin), input ?? {}) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_READ)
  @Query(() => AdminCrmReportResponse, { name: 'crmReport', description: 'أداء المبيعات في فترة — للمندوب أرقامه هو، وللمشرف الفريق كله' })
  async crmReport(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input', { type: () => AdminCrmReportInput, nullable: true }) input: AdminCrmReportInput | null,
  ): Promise<AdminCrmReportResponse> {
    return { success: true, message: 'تم جلب التقرير', data: await this.reportService.execute(toCrmActor(String(userId), admin), input ?? {}) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_READ)
  @Query(() => AdminCrmTeamResponse, { name: 'crmTeam', description: 'فريق المبيعات بحمله، وحالة التوزيع التلقائي' })
  async crmTeam(): Promise<AdminCrmTeamResponse> {
    const [settings, reps] = await Promise.all([this.teamService.settings(), this.teamService.list()]);
    return {
      success: true,
      message: 'تم جلب الفريق',
      data: { settings: { ...settings, slaMinutes: settings.slaMinutes as never }, reps },
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_SETTINGS)
  @Query(() => AdminCrmCandidatesResponse, { name: 'crmRepCandidates', description: 'المشرفون اللي ممكن ينضمّوا للفريق (دورهم فيه crm.write)' })
  async crmRepCandidates(): Promise<AdminCrmCandidatesResponse> {
    return { success: true, message: 'تم جلب المرشّحين', data: await this.teamService.candidates() };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'createCrmContact', description: 'عميل بإيد مندوب — المكرّر بيرجع CRM_CONTACT_EXISTS' })
  async createCrmContact(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input') input: AdminCrmCreateContactInput,
  ): Promise<AdminCrmIdResponse> {
    const contact = await this.manageService.create(toCrmActor(String(userId), admin), input);
    return { success: true, message: 'تمت إضافة العميل', id: String(contact._id) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'updateCrmContact', description: 'البيانات والملاحظات والتأهيل' })
  async updateCrmContact(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: AdminCrmUpdateContactInput,
  ): Promise<AdminCrmIdResponse> {
    await this.manageService.update(toCrmActor(String(userId), admin), id, input);
    return { success: true, message: 'تم حفظ بيانات العميل', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_TEAM)
  @Mutation(() => AdminCrmIdResponse, { name: 'setCrmContactArchived', description: 'أرشفة أو استعادة — مفيش حذف' })
  async setCrmContactArchived(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
    @Args('archived', { type: () => Boolean }) archived: boolean,
  ): Promise<AdminCrmIdResponse> {
    await this.manageService.setArchived(toCrmActor(String(userId), admin), id, archived);
    return { success: true, message: archived ? 'تمت أرشفة العميل' : 'تمت استعادة العميل', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_TEAM)
  @Mutation(() => AdminCrmIdResponse, { name: 'mergeCrmContacts', description: 'دمج المكرّر في عميل واحد — كل التاريخ بينتقل' })
  async mergeCrmContacts(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('source', { type: () => ID }) source: string,
    @Args('target', { type: () => ID }) target: string,
  ): Promise<AdminCrmIdResponse> {
    await this.manageService.merge(toCrmActor(String(userId), admin), source, target);
    return { success: true, message: 'تم دمج العميلين', id: target };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_ASSIGN)
  @Mutation(() => AdminCrmAssignResponse, { name: 'assignCrmContacts', description: 'إسناد يدوي لعضو في فريق المبيعات، أو إعادة إلى غير المسندين' })
  async assignCrmContacts(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input') input: AdminCrmAssignInput,
  ): Promise<AdminCrmAssignResponse> {
    const data = await this.assignmentService.assign(toCrmActor(String(userId), admin), input.contactIds, input.owner ?? null);
    return { success: true, message: 'تم الإسناد', data };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'claimCrmContact', description: 'المندوب يستلم عميلًا غير مسند' })
  async claimCrmContact(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<AdminCrmIdResponse> {
    await this.assignmentService.claim(toCrmActor(String(userId), admin), id);
    return { success: true, message: 'تم استلام العميل', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'logCrmActivity', description: 'تسجيل تواصل أو ملاحظة — ومعاه قفل المهمّة والخطوة التالية' })
  async logCrmActivity(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input') input: AdminCrmLogActivityInput,
  ): Promise<AdminCrmIdResponse> {
    const activity = await this.activitiesService.log(toCrmActor(String(userId), admin), input);
    return { success: true, message: 'تم تسجيل التواصل', id: String(activity._id) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'editCrmActivity', description: 'تصحيح نصّ نشاطك خلال يوم — القديم محفوظ' })
  async editCrmActivity(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
    @Args('body', { type: () => String }) body: string,
  ): Promise<AdminCrmIdResponse> {
    await this.activitiesService.edit(toCrmActor(String(userId), admin), id, String(body ?? '').slice(0, 4000));
    return { success: true, message: 'تم تعديل النشاط', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'createCrmTask' })
  async createCrmTask(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input') input: AdminCrmCreateTaskInput,
  ): Promise<AdminCrmIdResponse> {
    const task = await this.tasksService.create(toCrmActor(String(userId), admin), input);
    return { success: true, message: 'تمت إضافة المهمّة', id: String(task._id) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'completeCrmTask', description: 'من غير تسجيل تواصل — آخر مهمّة على صفقة مفتوحة محتاجة خطوة بعدها' })
  async completeCrmTask(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<AdminCrmIdResponse> {
    await this.tasksService.complete(toCrmActor(String(userId), admin), id, null);
    return { success: true, message: 'تم إنجاز المهمّة', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'rescheduleCrmTask' })
  async rescheduleCrmTask(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
    @Args('dueAt', { type: () => Date }) dueAt: Date,
  ): Promise<AdminCrmIdResponse> {
    await this.tasksService.reschedule(toCrmActor(String(userId), admin), id, dueAt);
    return { success: true, message: 'تم تغيير موعد المهمّة', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'cancelCrmTask' })
  async cancelCrmTask(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<AdminCrmIdResponse> {
    await this.tasksService.cancel(toCrmActor(String(userId), admin), id);
    return { success: true, message: 'تم إلغاء المهمّة', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'createCrmDeal', description: 'صفقة جديدة — مع خطوتها التالية لو مفيش مهمّة مفتوحة' })
  async createCrmDeal(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input') input: AdminCrmCreateDealInput,
  ): Promise<AdminCrmIdResponse> {
    const deal = await this.dealsService.create(toCrmActor(String(userId), admin), input);
    return { success: true, message: 'تم فتح الصفقة', id: String(deal._id) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'updateCrmDeal' })
  async updateCrmDeal(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: AdminCrmSaveDealInput,
  ): Promise<AdminCrmIdResponse> {
    await this.dealsService.update(toCrmActor(String(userId), admin), id, input);
    return { success: true, message: 'تم حفظ الصفقة', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'moveCrmDeal', description: 'نقل لمرحلة — للأمام بشروطها (CRM_STAGE_REQUIREMENT)' })
  async moveCrmDeal(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
    @Args('stage', { type: () => String }) stage: string,
  ): Promise<AdminCrmIdResponse> {
    await this.dealsService.move(toCrmActor(String(userId), admin), id, String(stage ?? '').slice(0, 30));
    return { success: true, message: 'تم نقل الصفقة', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_WRITE)
  @Mutation(() => AdminCrmIdResponse, { name: 'loseCrmDeal', description: '«خسرنا» بسبب — «كسبنا» من الدفع نفسه بس' })
  async loseCrmDeal(
    @CurrentUser('_id') userId: string,
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: AdminCrmLoseDealInput,
  ): Promise<AdminCrmIdResponse> {
    await this.dealsService.lose(toCrmActor(String(userId), admin), id, input.reason, input.note ?? null);
    return { success: true, message: 'تم إغلاق الصفقة', id };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_SETTINGS)
  @Mutation(() => AdminCrmIdResponse, { name: 'addCrmRep', description: 'ضمّ مشرف لفريق المبيعات' })
  async addCrmRep(
    @CurrentUser('_id') userId: string,
    @Args('userId', { type: () => ID }) target: string,
    @Args('input', { type: () => AdminCrmSaveRepInput, nullable: true }) input: AdminCrmSaveRepInput | null,
  ): Promise<AdminCrmIdResponse> {
    await this.teamService.add(new Types.ObjectId(String(userId)), target, input ?? {});
    return { success: true, message: 'تمت إضافة العضو إلى الفريق', id: target };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.CRM_SETTINGS)
  @Mutation(() => AdminCrmIdResponse, { name: 'updateCrmRep', description: 'الإيقاف والنصيب والسقف اليومي والغياب' })
  async updateCrmRep(@Args('id', { type: () => ID }) id: string, @Args('input') input: AdminCrmSaveRepInput): Promise<AdminCrmIdResponse> {
    await this.teamService.update(id, input);
    return { success: true, message: 'تم حفظ بيانات العضو', id };
  }
}
