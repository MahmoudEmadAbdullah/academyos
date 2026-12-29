import { UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Types } from 'mongoose';
import {
  FindMarketingLibraryService,
  FindMarketingReportService,
  FindMarketingSignupsService,
  ManageCampaignCostsService,
  SaveCampaignLinkService,
  SaveMarketingCampaignService,
  SaveMarketingItemService,
  type MarketingReport,
  type SignupRow,
} from 'src/domains/marketing/admin-marketing/services';
import type { CampaignCost } from 'src/domains/marketing/marketing/schemas/campaign-cost.schema';
import type { CampaignLink } from 'src/domains/marketing/marketing/schemas/campaign-link.schema';
import type { MarketingChange } from 'src/domains/marketing/marketing/schemas/history.schema';
import type { MarketingCampaign } from 'src/domains/marketing/marketing/schemas/marketing-campaign.schema';
import type { MarketingItem } from 'src/domains/marketing/marketing/schemas/marketing-item.schema';
import { marketingLinkHosts } from 'src/domains/marketing/marketing/utils/marketing-code.util';
import type { FunnelMetrics } from 'src/domains/marketing/marketing/utils/marketing-metrics.util';
import type { ResolvedAdminScopes } from 'src/domains/users/admin-auth/admin-scopes/services';
import { CurrentAdmin, CurrentUser, RequireScope } from 'src/gateways/shared/decorators';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CONVERSION_WINDOWS, DEFAULT_CONVERSION_WINDOW, MARKETING_AUDIENCE_KINDS, MARKETING_CONTENT_KINDS, MARKETING_GO_ROUTE, MARKETING_MEDIUMS, MARKETING_MIN_SAMPLE, MARKETING_SOURCES } from 'src/shared/constants';
import {
  AdminAddCampaignCostInput,
  AdminCampaignCost,
  AdminCampaignCostResponse,
  AdminCampaignLink,
  AdminCampaignLinkResponse,
  AdminCampaignLinksInput,
  AdminCampaignLinksResponse,
  AdminCreateCampaignLinkInput,
  AdminMarketingCampaign,
  AdminMarketingCampaignDetailResponse,
  AdminMarketingCampaignInput,
  AdminMarketingCampaignResponse,
  AdminMarketingCampaignsResponse,
  AdminMarketingChange,
  AdminMarketingItem,
  AdminMarketingItemInput,
  AdminMarketingItemResponse,
  AdminMarketingItemsResponse,
  AdminMarketingOptionsResponse,
  AdminMarketingReport,
  AdminMarketingReportInput,
  AdminMarketingReportResponse,
  AdminMarketingSignup,
  AdminMarketingSignupsInput,
  AdminMarketingSignupsResponse,
  AdminSlugAvailableResponse,
  AdminUpdateCampaignLinkInput,
  AdminUserMarketingResponse,
} from './marketing.models';
import {
  CUSTOMER_SEGMENTS,
  HEARD_FROM_OPTIONS,
  MarketingCampaignStatus,
  MarketingItemStatus,
  MarketingLinkStatus,
  MarketingShelf,
  REST_API_PREFIX,
  STUDENT_BANDS,
} from '@academyos/constants';
import { AdminScope } from '@academyos/enums';

type Row<T> = T & { _id: Types.ObjectId; createdAt?: Date };

const toHistory = (rows: MarketingChange[] | undefined): AdminMarketingChange[] =>
  (rows ?? []).map((row) => ({ at: row.at, by: String(row.by), field: row.field, from: row.from ?? null, to: row.to ?? null }));

const toReport = (report: MarketingReport): AdminMarketingReport => ({ ...report, dimensions: report.dimensions.map((dimension) => ({ ...dimension })) });

const toCampaign = (row: Row<MarketingCampaign>, metrics: FunnelMetrics | null, linksCount: number): AdminMarketingCampaign => ({
  _id: String(row._id),
  code: row.code,
  name: row.name,
  goal: row.goal ?? null,
  startsOn: row.startsOn ?? null,
  endsOn: row.endsOn ?? null,
  budgetMinor: row.budgetMinor ?? null,
  status: row.status,
  linksCount,
  metrics,
  history: toHistory(row.history),
  createdAt: row.createdAt ?? null,
});

const toItem = (row: Row<MarketingItem>, metrics: FunnelMetrics | null): AdminMarketingItem => ({
  _id: String(row._id),
  shelf: row.shelf,
  code: row.code,
  name: row.name,
  kind: row.kind,
  category: row.category ?? null,
  description: row.description ?? null,
  thumbnail: row.thumbnail ?? null,
  status: row.status,
  metrics,
  createdAt: row.createdAt ?? null,
});

const toCost = (row: Row<CampaignCost>): AdminCampaignCost => ({
  _id: String(row._id),
  campaign: String(row.campaign),
  link: row.link ? String(row.link) : null,
  from: row.from,
  to: row.to,
  amountMinor: row.amountMinor,
  original: row.original ?? null,
  note: row.note ?? null,
  createdBy: String(row.createdBy),
  createdAt: row.createdAt ?? null,
  voidedAt: row.voidedAt ?? null,
  voidedBy: row.voidedBy ? String(row.voidedBy) : null,
});

@Resolver()
export class AdminMarketingResolver {
  private readonly shortBase: string;

  constructor(
    private readonly reportService: FindMarketingReportService,
    private readonly libraryService: FindMarketingLibraryService,
    private readonly signupsService: FindMarketingSignupsService,
    private readonly campaignService: SaveMarketingCampaignService,
    private readonly itemService: SaveMarketingItemService,
    private readonly linkService: SaveCampaignLinkService,
    private readonly costService: ManageCampaignCostsService,
    config: ConfigService,
  ) {
    const origin = process.env.MARKETING_SHORT_ORIGIN || `${config.get<string>('publicApiOrigin') ?? ''}/${REST_API_PREFIX}/${MARKETING_GO_ROUTE}`;
    this.shortBase = origin.replace(/\/+$/, '');
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminMarketingOptionsResponse, { name: 'marketingOptions', description: 'القوايم المقفولة وبداية الرابط القصير' })
  marketingOptions(): AdminMarketingOptionsResponse {
    return {
      success: true,
      message: 'تم جلب الخيارات',
      data: {
        sources: [...MARKETING_SOURCES],
        mediums: [...MARKETING_MEDIUMS],
        heardFrom: [...HEARD_FROM_OPTIONS],
        segments: [...CUSTOMER_SEGMENTS],
        students: [...STUDENT_BANDS],
        contentKinds: [...MARKETING_CONTENT_KINDS],
        audienceKinds: [...MARKETING_AUDIENCE_KINDS],
        windows: [...CONVERSION_WINDOWS],
        defaultWindow: DEFAULT_CONVERSION_WINDOW,
        minSample: MARKETING_MIN_SAMPLE,
        shortUrlBase: this.shortBase,
        linkHosts: marketingLinkHosts(),
      },
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminMarketingReportResponse, { name: 'marketingOverview', description: 'القُمع للدفعة وتقسيمه بكل الأبعاد والفترة السابقة' })
  async marketingOverview(@Args('input', { type: () => AdminMarketingReportInput, nullable: true }) input: AdminMarketingReportInput | null): Promise<AdminMarketingReportResponse> {
    return { success: true, message: 'تم جلب التقرير', data: toReport(await this.reportService.overview(input ?? {})) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminMarketingCampaignsResponse, { name: 'marketingCampaigns', description: 'كل الحملات بأرقامها في الفترة' })
  async marketingCampaigns(
    @Args('input', { type: () => AdminMarketingReportInput, nullable: true }) input: AdminMarketingReportInput | null,
    @Args('status', { type: () => String, nullable: true }) status: string | null,
  ): Promise<AdminMarketingCampaignsResponse> {
    const [campaigns, { settings, rows }, links] = await Promise.all([
      this.libraryService.campaigns(status),
      this.reportService.campaignRows(input ?? {}),
      this.libraryService.links({}),
    ]);
    const counts = new Map<string, number>();
    for (const link of links) counts.set(String(link.campaign), (counts.get(String(link.campaign)) ?? 0) + 1);
    return {
      success: true,
      message: 'تم جلب الحملات',
      from: settings.days[0],
      to: settings.days[settings.days.length - 1],
      data: campaigns.map((row) => toCampaign(row, rows.get(String(row._id)) ?? null, counts.get(String(row._id)) ?? 0)),
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminMarketingCampaignDetailResponse, { name: 'marketingCampaign', description: 'حملة بروابطها وتقريرها وصرفها' })
  async marketingCampaign(
    @Args('id', { type: () => ID }) id: string,
    @Args('input', { type: () => AdminMarketingReportInput, nullable: true }) input: AdminMarketingReportInput | null,
  ): Promise<AdminMarketingCampaignDetailResponse> {
    const { campaign, report, costs } = await this.reportService.campaign(id, input ?? {});
    const [links, linkMetrics] = await Promise.all([this.libraryService.links({ campaign: id }), this.reportService.linkRows(input ?? {}, campaign._id)]);
    const mapped = await this.toLinks(links, linkMetrics);
    return {
      success: true,
      message: 'تم جلب الحملة',
      data: {
        campaign: toCampaign(campaign, report.totals, links.length),
        report: toReport(report),
        links: mapped,
        costs: costs.map(toCost),
      },
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminMarketingItemsResponse, { name: 'marketingItems', description: 'مكتبة المحتوى أو الجماهير بأرقام الفترة' })
  async marketingItems(
    @Args('shelf', { type: () => String, nullable: true }) shelf: string | null,
    @Args('includeArchived', { type: () => Boolean, nullable: true }) includeArchived: boolean | null,
    @Args('input', { type: () => AdminMarketingReportInput, nullable: true }) input: AdminMarketingReportInput | null,
  ): Promise<AdminMarketingItemsResponse> {
    const [items, metrics] = await Promise.all([this.libraryService.items(shelf as MarketingShelf | null, includeArchived === true), this.reportService.itemRows(input ?? {})]);
    return { success: true, message: 'تم جلب المكتبة', data: items.map((row) => toItem(row, metrics.get(String(row._id)) ?? null)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminCampaignLinksResponse, { name: 'campaignLinks', description: 'الروابط بأرقام الفترة' })
  async campaignLinks(@Args('input', { type: () => AdminCampaignLinksInput, nullable: true }) input: AdminCampaignLinksInput | null): Promise<AdminCampaignLinksResponse> {
    const query = input ?? {};
    const campaign = query.campaign && Types.ObjectId.isValid(query.campaign) ? new Types.ObjectId(query.campaign) : null;
    const [links, metrics] = await Promise.all([this.libraryService.links(query), this.reportService.linkRows(query, campaign)]);
    return { success: true, message: 'تم جلب الروابط', data: await this.toLinks(links, metrics) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminSlugAvailableResponse, { name: 'campaignLinkSlugAvailable', description: 'المسار متاح؟ — للنموذج بس، الإنشاء بيفحص تاني' })
  async campaignLinkSlugAvailable(@Args('slug', { type: () => String }) slug: string): Promise<AdminSlugAvailableResponse> {
    return { success: true, message: 'تم الفحص', available: await this.linkService.slugAvailable(String(slug ?? '').slice(0, 60)) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminMarketingSignupsResponse, { name: 'marketingSignups', description: 'سطر لكل حساب: جه منين، عمل منصّة، دفع ولا لأ' })
  async marketingSignups(
    @CurrentAdmin() admin: ResolvedAdminScopes,
    @Args('input', { type: () => AdminMarketingSignupsInput, nullable: true }) input: AdminMarketingSignupsInput | null,
  ): Promise<AdminMarketingSignupsResponse> {
    const result = await this.signupsService.execute(input ?? {});
    const contact = admin.isSuperAdmin || admin.scopes.includes(AdminScope.USERS_READ);
    return {
      success: true,
      message: 'تم جلب التسجيلات',
      data: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        from: result.settings.days[0],
        to: result.settings.days[result.settings.days.length - 1],
        rows: result.rows.map((row) => toSignup(row, contact)),
      },
    };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_READ)
  @Query(() => AdminUserMarketingResponse, { name: 'userMarketingAttribution', description: 'حساب واحد جه منين — بطاقة «جاء من»' })
  async userMarketingAttribution(@CurrentAdmin() admin: ResolvedAdminScopes, @Args('userId', { type: () => ID }) userId: string): Promise<AdminUserMarketingResponse> {
    const row = await this.signupsService.ofUser(userId);
    const contact = admin.isSuperAdmin || admin.scopes.includes(AdminScope.USERS_READ);
    return { success: true, message: 'تم جلب المصدر', data: row ? toSignup(row, contact) : null };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_WRITE)
  @Mutation(() => AdminMarketingCampaignResponse, { name: 'createMarketingCampaign', description: 'حملة جديدة — الكود بيتولّد ومابيتغيّرش' })
  async createMarketingCampaign(@Args('input') input: AdminMarketingCampaignInput, @CurrentUser('_id') adminId: string): Promise<AdminMarketingCampaignResponse> {
    const row = await this.campaignService.create({ ...input, status: null }, String(adminId));
    return { success: true, message: 'تم إنشاء الحملة', data: toCampaign(row, null, 0) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_WRITE)
  @Mutation(() => AdminMarketingCampaignResponse, { name: 'updateMarketingCampaign', description: 'الاسم والهدف والتواريخ والميزانية والحالة' })
  async updateMarketingCampaign(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: AdminMarketingCampaignInput,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminMarketingCampaignResponse> {
    const { name, goal, startsOn, endsOn, budgetMinor } = input;
    const row = await this.campaignService.update(id, { name, goal, startsOn, endsOn, budgetMinor, status: input.status as MarketingCampaignStatus | null }, String(adminId));
    return { success: true, message: 'تم تحديث الحملة', data: toCampaign(row, null, 0) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_WRITE)
  @Mutation(() => AdminMarketingItemResponse, { name: 'createMarketingItem', description: 'محتوى أو جمهور جديد في المكتبة' })
  async createMarketingItem(@Args('input') input: AdminMarketingItemInput, @CurrentUser('_id') adminId: string): Promise<AdminMarketingItemResponse> {
    const row = await this.itemService.create({ ...input, shelf: input.shelf as MarketingShelf | null, status: null }, String(adminId));
    return { success: true, message: 'تمت الإضافة إلى المكتبة', data: toItem(row, null) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_WRITE)
  @Mutation(() => AdminMarketingItemResponse, { name: 'updateMarketingItem', description: 'تعديل عنصر أو أرشفته — الكود مابيتغيّرش' })
  async updateMarketingItem(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: AdminMarketingItemInput,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminMarketingItemResponse> {
    const { name, kind, category, description, thumbnail } = input;
    const row = await this.itemService.update(id, { name, kind, category, description, thumbnail, status: input.status as MarketingItemStatus | null }, String(adminId));
    return { success: true, message: 'تم تحديث العنصر', data: toItem(row, null) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_WRITE)
  @Mutation(() => AdminCampaignLinkResponse, { name: 'createCampaignLink', description: 'رابط قصير جوّه حملة' })
  async createCampaignLink(@Args('input') input: AdminCreateCampaignLinkInput, @CurrentUser('_id') adminId: string): Promise<AdminCampaignLinkResponse> {
    const row = await this.linkService.create(input, String(adminId));
    const [link] = await this.toLinks([row], new Map());
    return { success: true, message: 'تم إنشاء الرابط', data: link };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_WRITE)
  @Mutation(() => AdminCampaignLinkResponse, { name: 'updateCampaignLink', description: 'الوجهة والحالة والانتهاء — الحملة والوسم مابيتغيّروش' })
  async updateCampaignLink(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: AdminUpdateCampaignLinkInput,
    @CurrentUser('_id') adminId: string,
  ): Promise<AdminCampaignLinkResponse> {
    const { clearExpiry, expiresAt, ...rest } = input;
    const row = await this.linkService.update(
      id,
      { ...rest, status: rest.status as MarketingLinkStatus | null, expiresAt: clearExpiry ? null : (expiresAt ?? undefined) },
      String(adminId),
    );
    const [link] = await this.toLinks([row], new Map());
    return { success: true, message: 'تم تحديث الرابط', data: link };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_WRITE)
  @Mutation(() => AdminCampaignCostResponse, { name: 'addCampaignCost', description: 'صرف على حملة أو رابط لمدى أيام' })
  async addCampaignCost(@Args('input') input: AdminAddCampaignCostInput, @CurrentUser('_id') adminId: string): Promise<AdminCampaignCostResponse> {
    const row = await this.costService.add(input, String(adminId));
    return { success: true, message: 'تم تسجيل الصرف', data: toCost(row) };
  }

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.MARKETING_WRITE)
  @Mutation(() => AdminCampaignCostResponse, { name: 'voidCampaignCost', description: 'إلغاء صرف غلط — بيفضل ظاهر' })
  async voidCampaignCost(@Args('id', { type: () => ID }) id: string, @CurrentUser('_id') adminId: string): Promise<AdminCampaignCostResponse> {
    const row = await this.costService.void(id, String(adminId));
    return { success: true, message: 'تم إلغاء الصرف', data: toCost(row) };
  }

  private async toLinks(links: Row<CampaignLink>[], metrics: Map<string, FunnelMetrics>): Promise<AdminCampaignLink[]> {
    const [campaigns, items] = await Promise.all([this.libraryService.campaigns(), this.libraryService.items(null, true)]);
    const ref = (rows: { _id: Types.ObjectId; name: string; code: string }[], id: Types.ObjectId | null) => {
      const row = id ? rows.find((candidate) => candidate._id.equals(id)) : null;
      return row ? { _id: String(row._id), name: row.name, code: row.code } : null;
    };
    return links.map((row) => ({
      _id: String(row._id),
      slug: row.slug,
      shortUrl: `${this.shortBase}/${row.slug}`,
      title: row.title ?? null,
      campaign: ref(campaigns, row.campaign),
      source: row.source,
      medium: row.medium,
      content: ref(items, row.content),
      audience: ref(items, row.audience),
      destination: row.destination,
      status: row.status,
      expiresAt: row.expiresAt ?? null,
      tags: row.tags ?? [],
      note: row.note ?? null,
      metrics: metrics.get(String(row._id)) ?? null,
      history: toHistory(row.history),
      createdAt: row.createdAt ?? null,
    }));
  }
}

const toRef = (row: { _id: Types.ObjectId; name: string; code: string } | null) => (row ? { _id: String(row._id), name: row.name, code: row.code } : null);

function toSignup(row: SignupRow, contact: boolean): AdminMarketingSignup {
  const value = row.attribution;
  return {
    user: row.user ? { _id: String(row.user._id), fullname: row.user.fullname ?? '', email: contact ? (row.user.email ?? null) : null, phone: contact ? (row.user.phone ?? null) : null } : null,
    registeredAt: value.registeredAt,
    method: value.method,
    client: value.client,
    last: value.last ?? null,
    first: value.first ?? null,
    campaign: toRef(row.refs.campaign),
    firstCampaign: toRef(row.refs.firstCampaign),
    link: toRef(row.refs.link),
    content: toRef(row.refs.content),
    audience: toRef(row.refs.audience),
    landing: value.landing ?? null,
    page: value.page ?? null,
    referrerHost: value.referrerHost ?? null,
    adIds: Object.keys(value.adIds ?? {}),
    heardFrom: value.heardFrom ?? null,
    segment: value.segment ?? null,
    students: value.students ?? null,
    subject: value.subject ?? null,
    referral: value.referral ?? null,
    platforms: row.platforms,
    firstPaidAt: row.firstPaidAt,
    cashMinor: row.cashMinor,
  };
}
