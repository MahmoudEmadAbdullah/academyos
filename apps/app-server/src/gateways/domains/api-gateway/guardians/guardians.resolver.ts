import { FindScopedStudentsService } from 'src/domains/courses/access/services';
import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services';
import {
  CheckWhatsappConnectionsService,
  ConnectWhatsappService,
  DisconnectWhatsappService,
  FindGuardianMessagesService,
  FindPlatformWhatsappService,
  GuardianSettingsService,
  SaveGuardianContactService,
} from 'src/domains/guardians/services';
import type { PlatformWhatsappDocument } from 'src/domains/guardians/schemas/platform-whatsapp.schema';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { WhatsAppCloudService } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentPlatform, CurrentStudent, CurrentUser, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import type { PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import {
  ApiConnectWhatsappInput,
  ApiGuardian,
  ApiGuardianContactInput,
  ApiGuardianMessagesInput,
  ApiGuardianMessagesResponse,
  ApiGuardianResponse,
  ApiGuardianSettingsResponse,
  ApiSaveGuardianSettingsInput,
  ApiSaveStudentGuardianInput,
  ApiWhatsappConnection,
  ApiWhatsappState,
  ApiWhatsappStateResponse,
} from './guardians.models';
import { GuardianConsentBy, PlatformAction } from '@academyos/enums';

const toApiWhatsapp = (connection: PlatformWhatsappDocument | null): ApiWhatsappConnection | null =>
  connection
    ? {
        phone: connection.displayPhone,
        verifiedName: connection.verifiedName,
        coexistence: connection.coexistence,
        status: connection.status,
        lastCheckedAt: connection.lastCheckedAt,
        templates: connection.templates.map((row) => ({
          kind: row.kind,
          language: row.language,
          status: row.status,
          rejectedReason: row.rejectedReason ?? null,
        })),
      }
    : null;

const toApiGuardian = (guardian: PlatformAccountDocument['guardian'] | null | undefined): ApiGuardian | null =>
  guardian
    ? {
        name: guardian.name ?? null,
        relation: guardian.relation ?? null,
        phone: guardian.phone ?? null,
        email: guardian.email ?? null,
        consentAt: guardian.consentAt ?? null,
        consentBy: guardian.consentBy ?? null,
        optOutAt: guardian.optOutAt ?? null,
      }
    : null;

@Resolver()
export class GuardiansResolver {
  constructor(
    private readonly findScopedStudentsService: FindScopedStudentsService,
    private readonly guardianSettingsService: GuardianSettingsService,
    private readonly saveGuardianContactService: SaveGuardianContactService,
    private readonly findGuardianMessagesService: FindGuardianMessagesService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly whatsAppCloudService: WhatsAppCloudService,
    private readonly findPlatformWhatsappService: FindPlatformWhatsappService,
    private readonly connectWhatsappService: ConnectWhatsappService,
    private readonly disconnectWhatsappService: DisconnectWhatsappService,
    private readonly checkWhatsappConnectionsService: CheckWhatsappConnectionsService,
  ) {}

  private whatsappState(connection: PlatformWhatsappDocument | null): ApiWhatsappState {
    return { signup: this.whatsAppCloudService.signupConfig(), connection: toApiWhatsapp(connection) };
  }

  private async whatsappAvailable(platformId: string): Promise<boolean> {
    return this.whatsAppCloudService.configured() || Boolean(await this.findPlatformWhatsappService.byPlatform(platformId));
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_WHATSAPP_READ)
  @Query(() => ApiWhatsappStateResponse, { name: 'platformWhatsapp', description: 'حالة ربط رقم واتساب المنصّة' })
  async platformWhatsapp(@CurrentPlatform() platform: PlatformDocument): Promise<ApiWhatsappStateResponse> {
    const connection = await this.findPlatformWhatsappService.byPlatform(String(platform._id));
    return { success: true, message: 'تم جلب الحالة', data: this.whatsappState(connection) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_WHATSAPP_WRITE)
  @Mutation(() => ApiWhatsappStateResponse, { name: 'connectWhatsapp', description: 'ربط رقم المدرّس بالكود الراجع من نافذة Meta' })
  async connectWhatsapp(
    @Args('input') input: ApiConnectWhatsappInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiWhatsappStateResponse> {
    const connection = await this.connectWhatsappService.execute(String(platform._id), userId, input);
    return { success: true, message: 'تم ربط الرقم', data: this.whatsappState(connection) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_WHATSAPP_WRITE)
  @Mutation(() => ApiWhatsappStateResponse, { name: 'refreshWhatsapp', description: 'قراءة حالة الرقم والقوالب من Meta دلوقتي' })
  async refreshWhatsapp(@CurrentPlatform() platform: PlatformDocument): Promise<ApiWhatsappStateResponse> {
    const connection = await this.findPlatformWhatsappService.byPlatform(String(platform._id));
    return {
      success: true,
      message: 'تم التحديث',
      data: this.whatsappState(connection && (await this.checkWhatsappConnectionsService.check(connection))),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_WHATSAPP_WRITE)
  @Mutation(() => ApiWhatsappStateResponse, { name: 'disconnectWhatsapp', description: 'فصل رقم المدرّس — الرسايل بترجع لرقم أكاديمي أو إس أو البريد' })
  async disconnectWhatsapp(@CurrentPlatform() platform: PlatformDocument): Promise<ApiWhatsappStateResponse> {
    await this.disconnectWhatsappService.execute(String(platform._id));
    return { success: true, message: 'تم فصل الرقم', data: this.whatsappState(null) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @Query(() => ApiGuardianSettingsResponse, { name: 'guardianSettings', description: 'رسائل أولياء الأمور المفتوحة في المنصّة' })
  async guardianSettings(@CurrentPlatform() platform: PlatformDocument): Promise<ApiGuardianSettingsResponse> {
    const value = await this.guardianSettingsService.get(String(platform._id));
    return { success: true, message: 'تم جلب الإعداد', data: { ...value, whatsapp: await this.whatsappAvailable(String(platform._id)) } };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiGuardianSettingsResponse, { name: 'saveGuardianSettings', description: 'تشغيل رسائل النتايج والملخّص الشهري لأولياء الأمور' })
  async saveGuardianSettings(
    @Args('input') input: ApiSaveGuardianSettingsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGuardianSettingsResponse> {
    const value = await this.guardianSettingsService.save(String(platform._id), input);
    return { success: true, message: 'تم حفظ الإعداد', data: { ...value, whatsapp: await this.whatsappAvailable(String(platform._id)) } };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('FindScopedStudentsService.assert — طالب من طلابه')
  @Query(() => ApiGuardianResponse, { name: 'studentGuardian', description: 'ولي أمر طالب' })
  async studentGuardian(
    @Args('platformAccount', { type: () => ID }) platformAccount: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGuardianResponse> {
    await this.findScopedStudentsService.assert(String(platform._id), platformAccount);
    const guardian = await this.saveGuardianContactService.find(String(platform._id), platformAccount);
    return { success: true, message: 'تم جلب ولي الأمر', data: toApiGuardian(guardian) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiGuardianResponse, { name: 'saveStudentGuardian', description: 'رقم ولي الأمر وبريده بموافقته — الفاضي بيمسحه' })
  async saveStudentGuardian(
    @Args('input') input: ApiSaveStudentGuardianInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGuardianResponse> {
    const guardian = await this.saveGuardianContactService.execute(String(platform._id), input.platformAccount, input, GuardianConsentBy.STAFF);
    return { success: true, message: 'تم حفظ بيانات ولي الأمر', data: toApiGuardian(guardian) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @Query(() => ApiGuardianMessagesResponse, { name: 'guardianMessages', description: 'سجلّ رسائل أولياء الأمور — من غير نصّ ولا رقم' })
  async guardianMessages(
    @Args('input', { nullable: true, type: () => ApiGuardianMessagesInput }) input: ApiGuardianMessagesInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGuardianMessagesResponse> {
    const platformId = String(platform._id);
    const result = await this.findGuardianMessagesService.execute(platformId, input ?? {});
    const names = await this.findPlatformAccountNamesService.execute(platformId, result.rows.map((row) => String(row.platformAccount)));
    return {
      success: true,
      message: 'تم جلب السجلّ',
      data: result.rows.map((row) => ({
        _id: String(row._id),
        platformAccount: String(row.platformAccount),
        name: names.get(String(row.platformAccount)) ?? null,
        kind: row.kind,
        channel: row.channel ?? null,
        status: row.status,
        error: row.error ?? null,
        createdAt: row.createdAt,
      })),
      pagination: result.pagination,
    };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiGuardianResponse, { name: 'myGuardian', description: 'ولي أمر الطالب الداخل' })
  async myGuardian(@Args('host') _host: string, @CurrentStudent() student: StudentContext): Promise<ApiGuardianResponse> {
    const guardian = await this.saveGuardianContactService.find(student.platform, student.platformAccount);
    return { success: true, message: 'تم جلب ولي الأمر', data: toApiGuardian(guardian) };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiGuardianResponse, { name: 'saveMyGuardian', description: 'الطالب بيكتب رقم ولي أمره بموافقته' })
  async saveMyGuardian(
    @Args('host') _host: string,
    @Args('input') input: ApiGuardianContactInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiGuardianResponse> {
    const guardian = await this.saveGuardianContactService.execute(student.platform, student.platformAccount, input, GuardianConsentBy.STUDENT);
    return { success: true, message: 'تم حفظ بيانات ولي الأمر', data: toApiGuardian(guardian) };
  }
}
