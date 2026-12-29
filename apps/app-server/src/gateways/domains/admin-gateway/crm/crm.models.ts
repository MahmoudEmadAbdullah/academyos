import { Field, Float, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDate, IsIn, IsInt, IsMongoId, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CRM_ACTIVITY_BODY_MAX, CRM_LOST_NOTE_MAX, CRM_NAME_MAX, CRM_PROBLEM_MAX, CRM_TASK_TITLE_MAX } from 'src/shared/constants';
import { CRM_ASSIGN_BATCH_MAX, CRM_CONTACT_SORTS, } from 'src/domains/crm/admin-crm/services';
import { CRM_ACTIVITY_KINDS, CRM_ACTIVITY_OUTCOMES, CRM_CONTACT_SOURCES, CRM_CONTACT_VIEWS, CRM_DEAL_KINDS, CRM_LOST_REASONS, CRM_TASK_KINDS, CUSTOMER_SEGMENTS, STUDENT_BANDS } from '@academyos/constants';

@ObjectType('AdminCrmPerson')
export class AdminCrmPerson {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
}

@ObjectType('AdminCrmOpenDeal')
export class AdminCrmOpenDeal {
  @Field(() => ID) id: string;
  @Field(() => String) kind: string;
  @Field(() => String) stage: string;
  @Field(() => Float, { nullable: true }) amountMinor: number | null;
}

@ObjectType('AdminCrmContact')
export class AdminCrmContact {
  @Field(() => ID) id: string;
  @Field(() => ID, { nullable: true }) userId: string | null;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) phone: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => String, { description: CRM_CONTACT_SOURCES.join(' · ') }) source: string;
  @Field(() => AdminCrmPerson, { nullable: true, description: '`null` = غير مسند' }) owner: AdminCrmPerson | null;
  @Field(() => Date, { nullable: true }) assignedAt: Date | null;
  @Field(() => String, { description: 'محسوبة من الاشتراك: lead · signed_up · trial · customer · expired' }) lifecycle: string;
  @Field(() => Int, { nullable: true }) daysLeft: number | null;
  @Field(() => String, { nullable: true }) planName: string | null;
  @Field(() => Int) platformsCount: number;
  @Field(() => Date, { nullable: true }) firstTouchAt: Date | null;
  @Field(() => Date, { nullable: true }) lastTouchAt: Date | null;
  @Field(() => Date, { nullable: true }) nextTaskAt: Date | null;
  @Field(() => Date, { nullable: true }) slaDueAt: Date | null;
  @Field(() => Boolean, { description: 'ميعاد أول تواصل فات ومحدّش كلّمه' }) slaOverdue: boolean;
  @Field(() => Date, { nullable: true, description: 'طلب تواصل ولسه محدّش ردّ' }) waitingSince: Date | null;
  @Field(() => Date, { nullable: true }) waitingDueAt: Date | null;
  @Field(() => AdminCrmOpenDeal, { nullable: true }) openDeal: AdminCrmOpenDeal | null;
  @Field(() => Boolean) archived: boolean;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminCrmTask')
export class AdminCrmTask {
  @Field(() => ID) id: string;
  @Field(() => ID) contactId: string;
  @Field(() => ID, { nullable: true }) dealId: string | null;
  @Field(() => String) kind: string;
  @Field(() => String) title: string;
  @Field(() => Date) dueAt: Date;
  @Field(() => String) status: string;
  @Field(() => Boolean) overdue: boolean;
  @Field(() => AdminCrmPerson) assignee: AdminCrmPerson;
}

@ObjectType('AdminCrmDeal')
export class AdminCrmDeal {
  @Field(() => ID) id: string;
  @Field(() => ID) contactId: string;
  @Field(() => ID, { nullable: true }) platformId: string | null;
  @Field(() => String) kind: string;
  @Field(() => String) stage: string;
  @Field(() => Date) stageEnteredAt: Date;
  @Field(() => String) status: string;
  @Field(() => Float) probability: number;
  @Field(() => String, { nullable: true }) targetPlan: string | null;
  @Field(() => Float, { nullable: true }) amountMinor: number | null;
  @Field(() => Date, { nullable: true }) expectedCloseAt: Date | null;
  @Field(() => AdminCrmPerson, { nullable: true }) owner: AdminCrmPerson | null;
  @Field(() => Date, { nullable: true }) closedAt: Date | null;
  @Field(() => Float, { nullable: true, description: 'الإيراد الكاش — `billing.read` بس' }) wonAmountMinor: number | null;
  @Field(() => Boolean) reversed: boolean;
  @Field(() => String, { nullable: true, description: 'sourced · influenced · none' }) attribution: string | null;
  @Field(() => String, { nullable: true }) lostReason: string | null;
  @Field(() => String, { nullable: true }) lostNote: string | null;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminCrmContactCounts')
export class AdminCrmContactCounts {
  @Field(() => Int) mine: number;
  @Field(() => Int) pool: number;
  @Field(() => Int) waiting: number;
  @Field(() => Int) overdue: number;
}

@ObjectType('AdminCrmContactsPage')
export class AdminCrmContactsPage {
  @Field(() => [AdminCrmContact]) rows: AdminCrmContact[];
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) limit: number;
  @Field(() => AdminCrmContactCounts) counts: AdminCrmContactCounts;
}

@ObjectType('AdminCrmContactsResponse')
export class AdminCrmContactsResponse extends BaseResponse {
  @Field(() => AdminCrmContactsPage) data: AdminCrmContactsPage;
}

@InputType('AdminCrmContactsInput')
export class AdminCrmContactsInput {
  @Field(() => String, { nullable: true, description: CRM_CONTACT_VIEWS.join(' · ') }) @IsOptional() @IsIn([...CRM_CONTACT_VIEWS]) view?: string | null;
  @Field(() => ID, { nullable: true, description: 'مسؤول بعينه — لمن يرى كل العملاء' }) @IsOptional() @IsMongoId() owner?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...CRM_CONTACT_SOURCES]) source?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) search?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) from?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) to?: string | null;
  @Field(() => String, { nullable: true, description: CRM_CONTACT_SORTS.join(' · ') }) @IsOptional() @IsIn([...CRM_CONTACT_SORTS]) sort?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(100) limit?: number | null;
}

@ObjectType('AdminCrmQualification')
export class AdminCrmQualification {
  @Field(() => String, { nullable: true }) segment: string | null;
  @Field(() => String, { nullable: true }) students: string | null;
  @Field(() => String, { nullable: true }) problem: string | null;
  @Field(() => Boolean, { nullable: true }) decisionMaker: boolean | null;
}

@ObjectType('AdminCrmSourceDetail')
export class AdminCrmSourceDetail {
  @Field(() => String, { nullable: true }) heardFrom: string | null;
  @Field(() => String, { nullable: true }) campaign: string | null;
  @Field(() => String, { nullable: true }) medium: string | null;
  @Field(() => String, { nullable: true }) referral: string | null;
}

@ObjectType('AdminCrmChange')
export class AdminCrmChange {
  @Field(() => Date) at: Date;
  @Field(() => AdminCrmPerson, { nullable: true, description: '`null` = النظام' }) by: AdminCrmPerson | null;
  @Field(() => String) field: string;
  @Field(() => String, { nullable: true }) from: string | null;
  @Field(() => String, { nullable: true }) to: string | null;
  @Field(() => String, { nullable: true }) reason: string | null;
}

@ObjectType('AdminCrmAccount')
export class AdminCrmAccount {
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
  @Field(() => Date, { nullable: true }) lastSeen: Date | null;
  @Field(() => Boolean) phoneVerified: boolean;
  @Field(() => Boolean) emailVerified: boolean;
}

@ObjectType('AdminCrmPlatformSubscription')
export class AdminCrmPlatformSubscription {
  @Field(() => String, { nullable: true }) planName: string | null;
  @Field(() => String, { description: 'paid · trial · expired' }) state: string;
  @Field(() => Int) daysLeft: number;
  @Field(() => Date) endsAt: Date;
  @Field(() => Boolean) autoRenew: boolean;
}

@ObjectType('AdminCrmPlatform')
export class AdminCrmPlatform {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
  @Field(() => String) status: string;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
  @Field(() => String, { nullable: true, description: 'مرحلة المنصّة من التحليلات' }) stage: string | null;
  @Field(() => Int, { nullable: true }) coursesPublished: number | null;
  @Field(() => Int, { nullable: true }) studentsTotal: number | null;
  @Field(() => AdminCrmPlatformSubscription, { nullable: true }) subscription: AdminCrmPlatformSubscription | null;
}

@ObjectType('AdminCrmPayment')
export class AdminCrmPayment {
  @Field(() => Date) at: Date;
  @Field(() => String, { description: 'first · later' }) kind: string;
  @Field(() => Float, { nullable: true, description: '`billing.read` بس' }) cashMinor: number | null;
  @Field(() => ID, { nullable: true }) platformId: string | null;
  @Field(() => Boolean) reversed: boolean;
}

@ObjectType('AdminCrmInbound')
export class AdminCrmInbound {
  @Field(() => String) kind: string;
  @Field(() => String, { nullable: true }) topic: string | null;
  @Field(() => Date) at: Date;
}

@ObjectType('AdminCrmActivity')
export class AdminCrmActivity {
  @Field(() => ID) id: string;
  @Field(() => String) kind: string;
  @Field(() => String, { nullable: true }) outcome: string | null;
  @Field(() => String) body: string;
  @Field(() => Date) at: Date;
  @Field(() => AdminCrmPerson) actor: AdminCrmPerson;
  @Field(() => Boolean) edited: boolean;
  @Field(() => Boolean) editable: boolean;
  @Field(() => ID, { nullable: true }) dealId: string | null;
}

@ObjectType('AdminCrmContactDetail')
export class AdminCrmContactDetail {
  @Field(() => AdminCrmContact) contact: AdminCrmContact;
  @Field(() => AdminCrmQualification) qualification: AdminCrmQualification;
  @Field(() => String) notes: string;
  @Field(() => AdminCrmSourceDetail) sourceDetail: AdminCrmSourceDetail;
  @Field(() => [AdminCrmChange]) history: AdminCrmChange[];
  @Field(() => AdminCrmAccount, { nullable: true }) account: AdminCrmAccount | null;
  @Field(() => [AdminCrmPlatform]) platforms: AdminCrmPlatform[];
  @Field(() => [AdminCrmPayment]) payments: AdminCrmPayment[];
  @Field(() => [AdminCrmInbound]) inbounds: AdminCrmInbound[];
  @Field(() => [AdminCrmActivity]) activities: AdminCrmActivity[];
  @Field(() => [AdminCrmTask]) tasks: AdminCrmTask[];
  @Field(() => [AdminCrmDeal]) deals: AdminCrmDeal[];
}

@ObjectType('AdminCrmContactDetailResponse')
export class AdminCrmContactDetailResponse extends BaseResponse {
  @Field(() => AdminCrmContactDetail) data: AdminCrmContactDetail;
}

@ObjectType('AdminCrmDayTask')
export class AdminCrmDayTask {
  @Field(() => AdminCrmTask) task: AdminCrmTask;
  @Field(() => AdminCrmContact) contact: AdminCrmContact;
}

@ObjectType('AdminCrmDayStats')
export class AdminCrmDayStats {
  @Field(() => Int) activitiesToday: number;
  @Field(() => Int) reachedToday: number;
  @Field(() => Int) openDeals: number;
  @Field(() => Int) wonThisMonth: number;
  @Field(() => Float, { nullable: true }) wonCashThisMonthMinor: number | null;
  @Field(() => Int, { description: 'غير المسندين — لمن يوزّع' }) pool: number;
}

@ObjectType('AdminCrmMyDay')
export class AdminCrmMyDay {
  @Field(() => [AdminCrmContact]) urgent: AdminCrmContact[];
  @Field(() => [AdminCrmDayTask]) tasks: AdminCrmDayTask[];
  @Field(() => [AdminCrmContact]) closingTrials: AdminCrmContact[];
  @Field(() => [AdminCrmContact]) untouched: AdminCrmContact[];
  @Field(() => AdminCrmDayStats) stats: AdminCrmDayStats;
}

@ObjectType('AdminCrmMyDayResponse')
export class AdminCrmMyDayResponse extends BaseResponse {
  @Field(() => AdminCrmMyDay) data: AdminCrmMyDay;
}

@ObjectType('AdminCrmPipelineDeal')
export class AdminCrmPipelineDeal extends AdminCrmDeal {
  @Field(() => String) contactName: string;
  @Field(() => Boolean, { description: 'من غير لمسة أسبوع' }) stale: boolean;
}

@ObjectType('AdminCrmPipelineColumn')
export class AdminCrmPipelineColumn {
  @Field(() => String) stage: string;
  @Field(() => Float) probability: number;
  @Field(() => Int) count: number;
  @Field(() => Float) amountMinor: number;
  @Field(() => Float) weightedMinor: number;
  @Field(() => [AdminCrmPipelineDeal]) deals: AdminCrmPipelineDeal[];
}

@ObjectType('AdminCrmPipelineResponse')
export class AdminCrmPipelineResponse extends BaseResponse {
  @Field(() => [AdminCrmPipelineColumn]) data: AdminCrmPipelineColumn[];
}

@ObjectType('AdminCrmRep')
export class AdminCrmRep {
  @Field(() => ID) id: string;
  @Field(() => ID) userId: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field(() => Boolean) active: boolean;
  @Field(() => Int) weight: number;
  @Field(() => Int, { nullable: true }) dailyCapacity: number | null;
  @Field(() => Date, { nullable: true }) awayUntil: Date | null;
  @Field(() => Boolean) away: boolean;
  @Field(() => Int) openContacts: number;
  @Field(() => Int) assignedToday: number;
  @Field(() => Int) overdueContacts: number;
  @Field(() => Int) overdueTasks: number;
}

@ObjectType('AdminCrmCandidate')
export class AdminCrmCandidate {
  @Field(() => ID) userId: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) email: string | null;
}

@ObjectType('AdminCrmBusinessHours')
export class AdminCrmBusinessHours {
  @Field(() => [Int], { description: 'أيام الأسبوع (الأحد = ٠)' }) days: number[];
  @Field(() => Int) startHour: number;
  @Field(() => Int) endHour: number;
}

@ObjectType('AdminCrmSlaMinutes')
export class AdminCrmSlaMinutes {
  @Field(() => Int) signup: number;
  @Field(() => Int) contact_form: number;
  @Field(() => Int) sales_request: number;
  @Field(() => Int) manual: number;
}

@ObjectType('AdminCrmSettings')
export class AdminCrmSettings {
  @Field(() => Boolean, { description: 'من `CRM_AUTO_ASSIGN` في إعدادات الخادم' }) autoAssign: boolean;
  @Field(() => Int) activeReps: number;
  @Field(() => AdminCrmBusinessHours) businessHours: AdminCrmBusinessHours;
  @Field(() => AdminCrmSlaMinutes) slaMinutes: AdminCrmSlaMinutes;
}

@ObjectType('AdminCrmTeam')
export class AdminCrmTeam {
  @Field(() => AdminCrmSettings) settings: AdminCrmSettings;
  @Field(() => [AdminCrmRep]) reps: AdminCrmRep[];
}

@ObjectType('AdminCrmTeamResponse')
export class AdminCrmTeamResponse extends BaseResponse {
  @Field(() => AdminCrmTeam) data: AdminCrmTeam;
}

@ObjectType('AdminCrmCandidatesResponse')
export class AdminCrmCandidatesResponse extends BaseResponse {
  @Field(() => [AdminCrmCandidate]) data: AdminCrmCandidate[];
}

@ObjectType('AdminCrmFunnel')
export class AdminCrmFunnel {
  @Field(() => Int) contacts: number;
  @Field(() => Int) assigned: number;
  @Field(() => Int) touched: number;
  @Field(() => Int) withinSla: number;
  @Field(() => Int) reached: number;
  @Field(() => Int) paid: number;
  @Field(() => Float, { nullable: true, description: 'وسيط دقايق الشغل لأول تواصل' }) firstTouchMedianMinutes: number | null;
  @Field(() => Float, { nullable: true }) slaRate: number | null;
  @Field(() => Float, { nullable: true }) reachRate: number | null;
  @Field(() => Float, { nullable: true }) paidRate: number | null;
}

@ObjectType('AdminCrmSourceFunnel')
export class AdminCrmSourceFunnel {
  @Field(() => String) source: string;
  @Field(() => AdminCrmFunnel) funnel: AdminCrmFunnel;
}

@ObjectType('AdminCrmActivityCount')
export class AdminCrmActivityCount {
  @Field(() => String) kind: string;
  @Field(() => Int) count: number;
  @Field(() => Int) reached: number;
}

@ObjectType('AdminCrmLostReasonCount')
export class AdminCrmLostReasonCount {
  @Field(() => String) reason: string;
  @Field(() => Int) count: number;
}

@ObjectType('AdminCrmDealsSummary')
export class AdminCrmDealsSummary {
  @Field(() => Int) won: number;
  @Field(() => Int) lost: number;
  @Field(() => Float, { nullable: true }) winRate: number | null;
  @Field(() => Float, { nullable: true }) wonCashMinor: number | null;
  @Field(() => Float, { nullable: true }) sourcedCashMinor: number | null;
  @Field(() => Float, { nullable: true }) influencedCashMinor: number | null;
  @Field(() => [AdminCrmLostReasonCount]) lostByReason: AdminCrmLostReasonCount[];
  @Field(() => Int) openCount: number;
  @Field(() => Float) openAmountMinor: number;
  @Field(() => Float) openWeightedMinor: number;
}

@ObjectType('AdminCrmRepReport')
export class AdminCrmRepReport {
  @Field(() => ID) userId: string;
  @Field(() => String) name: string;
  @Field(() => AdminCrmFunnel) funnel: AdminCrmFunnel;
  @Field(() => Int) activities: number;
  @Field(() => Int) won: number;
  @Field(() => Int) lost: number;
  @Field(() => Float, { nullable: true }) winRate: number | null;
  @Field(() => Float, { nullable: true }) wonCashMinor: number | null;
}

@ObjectType('AdminCrmReport')
export class AdminCrmReport {
  @Field(() => String) from: string;
  @Field(() => String) to: string;
  @Field(() => Int) minSample: number;
  @Field(() => AdminCrmFunnel) funnel: AdminCrmFunnel;
  @Field(() => [AdminCrmSourceFunnel]) bySource: AdminCrmSourceFunnel[];
  @Field(() => [AdminCrmActivityCount]) activities: AdminCrmActivityCount[];
  @Field(() => AdminCrmDealsSummary) deals: AdminCrmDealsSummary;
  @Field(() => [AdminCrmRepReport]) reps: AdminCrmRepReport[];
}

@ObjectType('AdminCrmReportResponse')
export class AdminCrmReportResponse extends BaseResponse {
  @Field(() => AdminCrmReport) data: AdminCrmReport;
}

@ObjectType('AdminCrmIdResponse')
export class AdminCrmIdResponse extends BaseResponse {
  @Field(() => ID, { nullable: true }) id: string | null;
}

@ObjectType('AdminCrmAssignResult')
export class AdminCrmAssignResult {
  @Field(() => Int) assigned: number;
  @Field(() => Int, { description: 'تغيّر مسؤولهم في اللحظة نفسها' }) conflicted: number;
}

@ObjectType('AdminCrmAssignResponse')
export class AdminCrmAssignResponse extends BaseResponse {
  @Field(() => AdminCrmAssignResult) data: AdminCrmAssignResult;
}

@InputType('AdminCrmCreateContactInput')
export class AdminCrmCreateContactInput {
  @Field(() => String) @IsString() @MaxLength(CRM_NAME_MAX) name: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(30) phone?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(160) email?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
}

@InputType('AdminCrmUpdateContactInput')
export class AdminCrmUpdateContactInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CRM_NAME_MAX) name?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(30) phone?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(160) email?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...CUSTOMER_SEGMENTS]) segment?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...STUDENT_BANDS]) students?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CRM_PROBLEM_MAX) problem?: string | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() decisionMaker?: boolean | null;
}

@InputType('AdminCrmNextTaskInput')
export class AdminCrmNextTaskInput {
  @Field(() => String, { description: CRM_TASK_KINDS.join(' · ') }) @IsIn([...CRM_TASK_KINDS]) kind: string;
  @Field(() => Date) @IsDate() @Type(() => Date) dueAt: Date;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CRM_TASK_TITLE_MAX) title?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() dealId?: string | null;
}

@InputType('AdminCrmCreateTaskInput')
export class AdminCrmCreateTaskInput extends AdminCrmNextTaskInput {
  @Field(() => ID) @IsMongoId() contactId: string;
}

@InputType('AdminCrmLogActivityInput')
export class AdminCrmLogActivityInput {
  @Field(() => ID) @IsMongoId() contactId: string;
  @Field(() => String, { description: CRM_ACTIVITY_KINDS.join(' · ') }) @IsIn([...CRM_ACTIVITY_KINDS]) kind: string;
  @Field(() => String, { nullable: true, description: CRM_ACTIVITY_OUTCOMES.join(' · ') }) @IsOptional() @IsIn([...CRM_ACTIVITY_OUTCOMES]) outcome?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CRM_ACTIVITY_BODY_MAX) body?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() dealId?: string | null;
  @Field(() => ID, { nullable: true, description: 'المهمّة اللي التواصل ده بيقفلها' }) @IsOptional() @IsMongoId() completeTaskId?: string | null;
  @Field(() => AdminCrmNextTaskInput, { nullable: true }) @IsOptional() @ValidateNested() @Type(() => AdminCrmNextTaskInput) nextTask?: AdminCrmNextTaskInput | null;
}

@InputType('AdminCrmSaveDealInput')
export class AdminCrmSaveDealInput {
  @Field(() => String, { nullable: true, description: 'مفتاح الباقة' }) @IsOptional() @IsString() @MaxLength(60) targetPlan?: string | null;
  @Field(() => Float, { nullable: true }) @IsOptional() @IsInt() @Min(0) amountMinor?: number | null;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() @Type(() => Date) expectedCloseAt?: Date | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() platformId?: string | null;
}

@InputType('AdminCrmCreateDealInput')
export class AdminCrmCreateDealInput extends AdminCrmSaveDealInput {
  @Field(() => ID) @IsMongoId() contactId: string;
  @Field(() => String, { description: CRM_DEAL_KINDS.join(' · ') }) @IsIn([...CRM_DEAL_KINDS]) kind: string;
  @Field(() => AdminCrmNextTaskInput, { nullable: true }) @IsOptional() @ValidateNested() @Type(() => AdminCrmNextTaskInput) nextTask?: AdminCrmNextTaskInput | null;
}

@InputType('AdminCrmLoseDealInput')
export class AdminCrmLoseDealInput {
  @Field(() => String, { description: CRM_LOST_REASONS.join(' · ') }) @IsIn([...CRM_LOST_REASONS]) reason: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(CRM_LOST_NOTE_MAX) note?: string | null;
}

@InputType('AdminCrmAssignInput')
export class AdminCrmAssignInput {
  @Field(() => [ID]) @IsArray() @ArrayMaxSize(CRM_ASSIGN_BATCH_MAX) @IsMongoId({ each: true }) contactIds: string[];
  @Field(() => ID, { nullable: true, description: '`null` = إعادة إلى غير المسندين' }) @IsOptional() @IsMongoId() owner?: string | null;
}

@InputType('AdminCrmSaveRepInput')
export class AdminCrmSaveRepInput {
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) @Max(10) weight?: number | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(1000) dailyCapacity?: number | null;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() @Type(() => Date) awayUntil?: Date | null;
}

@InputType('AdminCrmReportInput')
export class AdminCrmReportInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) from?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(10) to?: string | null;
}

@InputType('AdminCrmPipelineInput')
export class AdminCrmPipelineInput {
  @Field(() => String, { nullable: true, description: 'معرّف مسؤول · `none`' }) @IsOptional() @IsString() @MaxLength(30) owner?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsIn([...CRM_DEAL_KINDS]) kind?: string | null;
}

