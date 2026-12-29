import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, Field, Float, ID, InputType, Int, Mutation, ObjectType, Query, Resolver, registerEnumType } from '@nestjs/graphql';
import { IsEnum, IsIn, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import {
  AtlasBanRow,
  AtlasConversationRow,
  AtlasConversationState,
  DeleteAtlasConversationService,
  FindAtlasConversationService,
  FindAtlasConversationsPageService,
  GetAtlasOverviewService,
  ManageAtlasBansService,
} from 'src/domains/assistant/admin-assistant/services';
import { FindAllPlatformsService, FindPlatformsByIdsService, PlatformBrief } from 'src/domains/platforms/admin-platforms/services';
import { FindPlatformBySubdomainService } from 'src/domains/platforms/platforms/services/find-platform-by-subdomain.service';
import { FindAdminCandidateService } from 'src/domains/users/admin-auth/admin-permissions/services';
import { FindUsersPageService } from 'src/domains/users/admin-users/services';
import { FindUserNamesService } from 'src/domains/users/users/services/find-user-names.service';
import { CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInput } from '../shared/inputs/pagination.input';
import { AdminPaginationInfo } from '../shared/models/pagination.model';
import { AdminScope, AtlasBanKind } from '@academyos/enums';
import { ATLAS_CONVERSATION_STATES } from '@academyos/constants';

registerEnumType(AtlasBanKind, { name: 'AdminAtlasBanKind' });

const SEARCH_PLATFORMS_LIMIT = 100;
const OBJECT_ID = /^[a-f0-9]{24}$/i;
const BAN_CANDIDATES_LIMIT = 8;

@ObjectType('AdminAtlasMetric')
export class AdminAtlasMetric {
  @Field(() => String, { description: 'tokens · promptTokens · completionTokens · messages · conversations' }) key: string;
  @Field(() => Float) total: number;
  @Field(() => Float, { description: 'نفس القياس في الفترة السابقة بنفس الطول' }) previous: number;
  @Field(() => [Float]) series: number[];
}

@ObjectType('AdminAtlasPricing')
export class AdminAtlasPricing {
  @Field(() => Float, { description: 'دولار لكل مليون توكن دخل' }) inputPerM: number;
  @Field(() => Float, { description: 'دولار لكل مليون توكن خرج' }) outputPerM: number;
}

@ObjectType('AdminAtlasModelShare')
export class AdminAtlasModelShare {
  @Field(() => String) model: string;
  @Field(() => Float) tokens: number;
  @Field(() => Float, { nullable: true }) costUsd: number | null;
}

@ObjectType('AdminAtlasPlatform')
export class AdminAtlasPlatform {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String) subdomain: string;
}

@ObjectType('AdminAtlasPlatformUsage')
export class AdminAtlasPlatformUsage {
  @Field(() => AdminAtlasPlatform, { nullable: true, description: 'null لو المنصّة اتشالت من القاعدة' }) platform: AdminAtlasPlatform | null;
  @Field(() => Int) conversations: number;
  @Field(() => Int) messages: number;
  @Field(() => Float) tokens: number;
  @Field(() => Float, { nullable: true }) costUsd: number | null;
}

@ObjectType('AdminAtlasOverviewResponse')
export class AdminAtlasOverviewResponse extends BaseResponse {
  @Field(() => [String], { description: 'أيام الفترة YYYY-MM-DD بتوقيت القاهرة' }) days: string[];
  @Field(() => Int, { description: 'عدد منصّات فريق أكاديمي أو إس — مستثناة إلا مع includeInternal' }) internalPlatforms: number;
  @Field(() => Int, { description: 'عدد حسابات فريق أكاديمي أو إس — مستثناة إلا مع includeInternal' }) internalUsers: number;
  @Field(() => [AdminAtlasMetric]) metrics: AdminAtlasMetric[];
  @Field(() => Float, { nullable: true, description: 'تقديرية بالدولار — null من غير سعر في الإعدادات' }) costUsd: number | null;
  @Field(() => Float, { nullable: true }) previousCostUsd: number | null;
  @Field(() => AdminAtlasPricing, { nullable: true }) pricing: AdminAtlasPricing | null;
  @Field(() => Int) activePlatforms: number;
  @Field(() => Int) activeUsers: number;
  @Field(() => [AdminAtlasModelShare]) models: AdminAtlasModelShare[];
  @Field(() => [AdminAtlasPlatformUsage]) topPlatforms: AdminAtlasPlatformUsage[];
}

@InputType('AdminFindAtlasConversationsInput')
export class AdminFindAtlasConversationsInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: 'اسم المنصّة أو نطاقها الفرعي' })
  @IsOptional() @IsString() @MaxLength(80)
  search?: string;

  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId()
  platform?: string;

  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId()
  user?: string;

  @Field(() => String, { nullable: true, description: 'active · deleted' })
  @IsOptional() @IsIn([...ATLAS_CONVERSATION_STATES])
  state?: AtlasConversationState;
}

@ObjectType('AdminAtlasUser')
export class AdminAtlasUser {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'فاضي لو الحساب من غير اسم' }) fullname: string;
}

@ObjectType('AdminAtlasConversation')
export class AdminAtlasConversation {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => AdminAtlasPlatform, { nullable: true }) platform: AdminAtlasPlatform | null;
  @Field(() => AdminAtlasUser) user: AdminAtlasUser;
  @Field(() => Int) messageCount: number;
  @Field(() => Float) totalTokens: number;
  @Field(() => Float, { nullable: true }) costUsd: number | null;
  @Field(() => Date) lastMessageAt: Date;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
  @Field(() => Boolean, { description: 'حذفها صاحبها أو الإدارة — حذف منطقي' }) deleted: boolean;
}

@ObjectType('AdminAtlasConversationsResponse')
export class AdminAtlasConversationsResponse extends BaseResponse {
  @Field(() => [AdminAtlasConversation]) data: AdminAtlasConversation[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminAtlasToolCall')
export class AdminAtlasToolCall {
  @Field(() => String) name: string;
  @Field(() => Int, { nullable: true }) durationMs: number | null;
  @Field(() => Boolean) ok: boolean;
  @Field(() => String, { nullable: true }) error: string | null;
}

@ObjectType('AdminAtlasMessage')
export class AdminAtlasMessage {
  @Field(() => ID) _id: string;
  @Field(() => String, { description: 'user · assistant' }) role: string;
  @Field(() => String) content: string;
  @Field(() => String, { nullable: true, description: 'للردود: complete · stopped · failed' }) status: string | null;
  @Field(() => String, { nullable: true }) aiModel: string | null;
  @Field(() => Float, { nullable: true }) totalTokens: number | null;
  @Field(() => Float, { nullable: true }) costUsd: number | null;
  @Field(() => [AdminAtlasToolCall]) toolCalls: AdminAtlasToolCall[];
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminAtlasConversationResponse')
export class AdminAtlasConversationResponse extends BaseResponse {
  @Field(() => AdminAtlasConversation) conversation: AdminAtlasConversation;
  @Field(() => [AdminAtlasMessage]) messages: AdminAtlasMessage[];
  @Field(() => Boolean, { description: 'المعروض آخر الرسائل بس' }) truncated: boolean;
}

@InputType('AdminBanFromAtlasInput')
export class AdminBanFromAtlasInput {
  @Field(() => AtlasBanKind) @IsEnum(AtlasBanKind)
  kind: AtlasBanKind;

  @Field(() => String, { description: 'مستخدم: بريده أو هاتفه كاملًا · منصّة: نطاقها الفرعي · أو المعرّف مباشرةً' })
  @IsString() @IsNotEmpty() @MaxLength(120)
  target: string;

  @Field(() => String) @IsString() @MinLength(3) @MaxLength(200)
  reason: string;
}

@ObjectType('AdminAtlasBan')
export class AdminAtlasBan {
  @Field(() => ID) _id: string;
  @Field(() => AtlasBanKind) kind: AtlasBanKind;
  @Field(() => ID) target: string;
  @Field(() => String, { description: 'اسم المستخدم أو المنصّة — فاضي لو اتشال' }) targetName: string;
  @Field(() => String, { nullable: true, description: 'النطاق الفرعي للمنصّة' }) targetHint: string | null;
  @Field(() => String) reason: string;
  @Field(() => String) bannedByName: string;
  @Field(() => Date, { nullable: true }) createdAt: Date | null;
}

@ObjectType('AdminAtlasBanCandidate')
export class AdminAtlasBanCandidate {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true, description: 'بريد المستخدم أو هاتفه · النطاق الفرعي للمنصّة' }) hint: string | null;
  @Field(() => Boolean, { description: 'محظور بالفعل' }) banned: boolean;
}

@ObjectType('AdminAtlasBanCandidatesResponse')
export class AdminAtlasBanCandidatesResponse extends BaseResponse {
  @Field(() => [AdminAtlasBanCandidate]) candidates: AdminAtlasBanCandidate[];
}

@ObjectType('AdminAtlasBansResponse')
export class AdminAtlasBansResponse extends BaseResponse {
  @Field(() => [AdminAtlasBan]) bans: AdminAtlasBan[];
}

@ObjectType('AdminAtlasBanResponse')
export class AdminAtlasBanResponse extends BaseResponse {
  @Field(() => AdminAtlasBan) ban: AdminAtlasBan;
}

const toPlatform = (brief: PlatformBrief | undefined): AdminAtlasPlatform | null =>
  brief ? { _id: brief._id, name: brief.name, subdomain: brief.subdomain } : null;

@Resolver()
export class AdminAtlasResolver {
  constructor(
    private readonly getAtlasOverviewService: GetAtlasOverviewService,
    private readonly findAtlasConversationsPageService: FindAtlasConversationsPageService,
    private readonly findAtlasConversationService: FindAtlasConversationService,
    private readonly deleteAtlasConversationService: DeleteAtlasConversationService,
    private readonly manageAtlasBansService: ManageAtlasBansService,
    private readonly findPlatformsByIdsService: FindPlatformsByIdsService,
    private readonly findAllPlatformsService: FindAllPlatformsService,
    private readonly findPlatformBySubdomainService: FindPlatformBySubdomainService,
    private readonly findUserNamesService: FindUserNamesService,
    private readonly findAdminCandidateService: FindAdminCandidateService,
    private readonly findUsersPageService: FindUsersPageService,
  ) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ATLAS_READ)
  @Query(() => AdminAtlasOverviewResponse, {
    name: 'atlasOverview',
    description: 'استهلاك أطلس على كل المنصّات يومًا بيوم، وتوزيعه على النماذج والمنصّات — أرقام بس',
  })
  async atlasOverview(
    @Args('from', { type: () => String, nullable: true, description: 'YYYY-MM-DD' }) from: string | null,
    @Args('to', { type: () => String, nullable: true, description: 'YYYY-MM-DD' }) to: string | null,
    @Args('includeInternal', { type: () => Boolean, nullable: true, description: 'يحسب منصّات الفريق وحساباته (internal) — الافتراضي لأ' })
    includeInternal: boolean | null,
  ): Promise<AdminAtlasOverviewResponse> {
    const overview = await this.getAtlasOverviewService.execute({ from, to, includeInternal });
    const briefs = await this.findPlatformsByIdsService.execute(overview.topPlatforms.map((row) => row.platform));
    return {
      success: true,
      message: 'تم جلب استهلاك أطلس',
      ...overview,
      topPlatforms: overview.topPlatforms.map((row) => ({ ...row, platform: toPlatform(briefs.get(row.platform)) })),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ATLAS_READ)
  @Query(() => AdminAtlasConversationsResponse, { name: 'atlasConversations', description: 'محادثات أطلس على كل المنصّات — الأحدث نشاطًا أولًا' })
  async atlasConversations(
    @Args('input', { type: () => AdminFindAtlasConversationsInput, nullable: true }) input: AdminFindAtlasConversationsInput | null,
  ): Promise<AdminAtlasConversationsResponse> {
    const search = input?.search?.trim();
    let platforms: string[] | null = input?.platform ? [input.platform] : null;
    if (search) {
      const found = (await this.findAllPlatformsService.execute({ search, limit: SEARCH_PLATFORMS_LIMIT })) as { data?: { _id: unknown }[] };
      const matched = (found.data ?? []).map((platform) => String(platform._id));
      platforms = platforms ? platforms.filter((id) => matched.includes(id)) : matched;
    }

    const result = await this.findAtlasConversationsPageService.execute({
      platforms,
      user: input?.user ?? null,
      state: input?.state ?? null,
      page: input?.page,
      limit: input?.limit,
    });
    return { success: true, message: 'تم جلب المحادثات', data: await this.withNames(result.data), pagination: result.pagination };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ATLAS_READ)
  @Query(() => AdminAtlasConversationResponse, { name: 'atlasConversation', description: 'محادثة برسائلها ونداءات أدواتها — للتشخيص' })
  async atlasConversation(@Args('id', { type: () => ID }) id: string): Promise<AdminAtlasConversationResponse> {
    const detail = await this.findAtlasConversationService.execute(id);
    const [conversation] = await this.withNames([detail.conversation]);
    return { success: true, message: 'تم جلب المحادثة', conversation, messages: detail.messages, truncated: detail.truncated };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ATLAS_WRITE)
  @Mutation(() => BaseResponse, { name: 'deleteAtlasConversation', description: 'حذف منطقي ومسح جلسة النموذج — زي حذف صاحبها' })
  async deleteAtlasConversation(@Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.deleteAtlasConversationService.execute(id);
    return { success: true, message: 'تم حذف المحادثة' };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ATLAS_READ)
  @Query(() => AdminAtlasBansResponse, { name: 'atlasBans', description: 'المحظورون من أطلس — الأحدث أولًا' })
  async atlasBans(): Promise<AdminAtlasBansResponse> {
    return { success: true, message: 'تم جلب قائمة الحظر', bans: await this.withTargets(await this.manageAtlasBansService.list()) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ATLAS_WRITE)
  @Query(() => AdminAtlasBanCandidatesResponse, {
    name: 'atlasBanCandidates',
    description: 'مستخدمون أو منصّات لاختيار هدف الحظر — بحث بالاسم أو البريد/الهاتف أو النطاق، والأحدث أولًا',
  })
  async atlasBanCandidates(
    @Args('kind', { type: () => AtlasBanKind }) kind: AtlasBanKind,
    @Args('search', { type: () => String, nullable: true }) search: string | null,
  ): Promise<AdminAtlasBanCandidatesResponse> {
    const text = String(search ?? '').trim().slice(0, 80);
    let rows: { _id: string; name: string; hint: string | null }[];

    if (kind === AtlasBanKind.PLATFORM) {
      const found = (await this.findAllPlatformsService.execute({ search: text || undefined, limit: BAN_CANDIDATES_LIMIT })) as {
        data?: { _id: unknown; name: string; subdomain: string }[];
      };
      rows = (found.data ?? []).map((platform) => ({ _id: String(platform._id), name: platform.name, hint: platform.subdomain }));
    } else {
      const found = await this.findUsersPageService.execute({ search: text || null, limit: BAN_CANDIDATES_LIMIT });
      rows = found.data.map((user) => ({ _id: String(user._id), name: user.fullname ?? '', hint: user.email ?? user.phone ?? null }));
    }

    const banned = await this.manageAtlasBansService.bannedAmong(kind, rows.map((row) => row._id));
    return { success: true, message: 'تم جلب النتائج', candidates: rows.map((row) => ({ ...row, banned: banned.has(row._id) })) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ATLAS_WRITE)
  @Mutation(() => AdminAtlasBanResponse, { name: 'banFromAtlas', description: 'حظر مستخدم (على كل منصّاته) أو منصّة (بكل أعضائها) من أطلس — بيسري من الرسالة الجاية' })
  async banFromAtlas(@Args('input') input: AdminBanFromAtlasInput, @CurrentUser('_id') adminId: string): Promise<AdminAtlasBanResponse> {
    const targetId = await this.resolveTarget(input.kind, input.target.trim());
    const ban = await this.manageAtlasBansService.ban({ kind: input.kind, targetId, reason: input.reason, adminId: String(adminId) });
    const [row] = await this.withTargets([ban]);
    return { success: true, message: 'تم الحظر من أطلس', ban: row };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.ATLAS_WRITE)
  @Mutation(() => BaseResponse, { name: 'unbanFromAtlas', description: 'رفع الحظر' })
  async unbanFromAtlas(@Args('id', { type: () => ID }) id: string): Promise<BaseResponse> {
    await this.manageAtlasBansService.unban(id);
    return { success: true, message: 'تم رفع الحظر' };
  }

  private async resolveTarget(kind: AtlasBanKind, target: string): Promise<string> {
    if (kind === AtlasBanKind.PLATFORM) {
      if (OBJECT_ID.test(target)) {
        if ((await this.findPlatformsByIdsService.execute([target])).has(target.toLowerCase())) return target.toLowerCase();
      } else {
        const platform = await this.findPlatformBySubdomainService.execute(target);
        if (platform) return String(platform._id);
      }
      throw new NotFoundException('لا توجد منصّة بهذا النطاق الفرعي');
    }

    if (OBJECT_ID.test(target)) {
      if ((await this.findUserNamesService.execute([target])).has(target.toLowerCase())) return target.toLowerCase();
    } else {
      const user = await this.findAdminCandidateService.execute(target);
      if (user) return String(user._id);
    }
    throw new NotFoundException('لا يوجد حساب بهذا المعرّف');
  }

  private async withNames(rows: AtlasConversationRow[]): Promise<AdminAtlasConversation[]> {
    const [briefs, names] = await Promise.all([
      this.findPlatformsByIdsService.execute(rows.map((row) => row.platform)),
      this.findUserNamesService.execute(rows.map((row) => row.user)),
    ]);
    return rows.map((row) => ({
      ...row,
      platform: toPlatform(briefs.get(row.platform)),
      user: { _id: row.user, fullname: names.get(row.user) ?? '' },
    }));
  }

  private async withTargets(rows: AtlasBanRow[]): Promise<AdminAtlasBan[]> {
    const users = rows.filter((row) => row.kind === AtlasBanKind.USER).map((row) => row.target);
    const [briefs, names] = await Promise.all([
      this.findPlatformsByIdsService.execute(rows.filter((row) => row.kind === AtlasBanKind.PLATFORM).map((row) => row.target)),
      this.findUserNamesService.execute([...users, ...rows.map((row) => row.bannedBy)]),
    ]);
    return rows.map((row) => {
      const platform = row.kind === AtlasBanKind.PLATFORM ? briefs.get(row.target) : undefined;
      return {
        _id: row._id,
        kind: row.kind,
        target: row.target,
        targetName: platform?.name ?? (row.kind === AtlasBanKind.USER ? (names.get(row.target) ?? '') : ''),
        targetHint: platform?.subdomain ?? null,
        reason: row.reason,
        bannedByName: names.get(row.bannedBy) ?? '',
        createdAt: row.createdAt,
      };
    });
  }
}
