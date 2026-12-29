import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CONVERSION_WINDOWS, DEFAULT_CONVERSION_WINDOW, MARKETING_TOP_ROWS } from 'src/shared/constants';
import { endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { resolveOverviewRange } from 'src/shared/utils/day-series.util';
import { CampaignCost, CampaignCostDocument } from '../../marketing/schemas/campaign-cost.schema';
import { CampaignLink, CampaignLinkDocument } from '../../marketing/schemas/campaign-link.schema';
import { MarketingCampaign, MarketingCampaignDocument } from '../../marketing/schemas/marketing-campaign.schema';
import { MarketingItem, MarketingItemDocument } from '../../marketing/schemas/marketing-item.schema';
import { addFunnel, allocateCost, deriveMetrics, EMPTY_FUNNEL, type FunnelCounts, type FunnelMetrics } from '../../marketing/utils/marketing-metrics.util';
import { LAST_ONLY_DIMENSIONS, MarketingFunnelService, type DimensionKey, type FunnelRow } from './marketing-funnel.service';
import { ATTRIBUTION_MODELS, AttributionModel, MarketingDimension } from '@academyos/constants';
import { MarketingErrorCode } from '@academyos/enums';

export interface ReportQuery {
  from?: string | null;
  to?: string | null;
  windowDays?: number | null;
  model?: string | null;
  includeInternal?: boolean | null;
}

export interface ReportRow {
  key: string;
  label: string | null;
  detail: string | null;
  registered: boolean;
  metrics: FunnelMetrics;
}

export interface ReportDimension {
  dimension: MarketingDimension;
  rows: ReportRow[];
  truncated: boolean;
}

export interface MarketingReport {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  windowDays: number;
  model: AttributionModel;
  totals: FunnelMetrics;
  previous: FunnelMetrics;
  daily: { day: string; signups: number; attributed: number; customers: number }[];
  dimensions: ReportDimension[];
  journeys: { first: { source: string | null; campaign: string | null }; last: { source: string | null; campaign: string | null }; signups: number; customers: number }[];
  lastOnly: MarketingDimension[];
  internalUsers: number;
}

export interface Settings {
  days: string[];
  previousDays: string[];
  start: Date;
  end: Date;
  previousStart: Date;
  previousEnd: Date;
  windowDays: number;
  model: AttributionModel;
  includeInternal: boolean;
}

const OVERVIEW_DIMENSIONS: MarketingDimension[] = ['source', 'medium', 'campaign', 'content', 'audience', 'heard_from', 'segment', 'students', 'page', 'client'];
const CAMPAIGN_DIMENSIONS: MarketingDimension[] = ['link', 'source', 'medium', 'content', 'audience', 'heard_from', 'segment', 'students', 'page'];

@Injectable()
export class FindMarketingReportService {
  constructor(
    private readonly funnel: MarketingFunnelService,
    @InjectModel(MarketingCampaign.name) private readonly campaignModel: Model<MarketingCampaignDocument>,
    @InjectModel(CampaignLink.name) private readonly linkModel: Model<CampaignLinkDocument>,
    @InjectModel(MarketingItem.name) private readonly itemModel: Model<MarketingItemDocument>,
    @InjectModel(CampaignCost.name) private readonly costModel: Model<CampaignCostDocument>,
  ) {}

  settings(query: ReportQuery, now = new Date()): Settings {
    const range = resolveOverviewRange(query.from, query.to, now);
    const windowDays = (CONVERSION_WINDOWS as readonly number[]).includes(Number(query.windowDays)) ? Number(query.windowDays) : DEFAULT_CONVERSION_WINDOW;
    const model = (ATTRIBUTION_MODELS as readonly string[]).includes(String(query.model)) ? (query.model as AttributionModel) : 'last';
    return {
      days: range.days,
      previousDays: range.previousDays,
      start: startOfCairoDay(range.days[0]),
      end: endOfCairoDay(range.days[range.days.length - 1]),
      previousStart: startOfCairoDay(range.previousDays[0]),
      previousEnd: endOfCairoDay(range.previousDays[range.previousDays.length - 1]),
      windowDays,
      model,
      includeInternal: query.includeInternal === true,
    };
  }

  async overview(query: ReportQuery, now = new Date()): Promise<MarketingReport> {
    return this.build(this.settings(query, now), OVERVIEW_DIMENSIONS, null, now);
  }

  async campaign(id: string, query: ReportQuery, now = new Date()) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException({ code: MarketingErrorCode.CAMPAIGN_NOT_FOUND, message: 'الحملة غير موجودة' });
    const campaign = await this.campaignModel.findById(id).lean();
    if (!campaign) throw new NotFoundException({ code: MarketingErrorCode.CAMPAIGN_NOT_FOUND, message: 'الحملة غير موجودة' });
    const settings = this.settings(query, now);
    const report = await this.build(settings, CAMPAIGN_DIMENSIONS, campaign._id, now);
    const costs = await this.costModel.find({ campaign: campaign._id }).sort({ from: -1, createdAt: -1 }).lean();
    return { campaign, report, costs };
  }

  async campaignRows(query: ReportQuery, now = new Date()): Promise<{ settings: Settings; rows: Map<string, FunnelMetrics> }> {
    const settings = this.settings(query, now);
    const excluded = await this.funnel.excluded(settings.includeInternal);
    const [result, clicks, costs] = await Promise.all([
      this.funnel.execute({ ...this.base(settings, excluded.users, now), dimensions: ['campaign'] }),
      this.funnel.clicks({ start: settings.start, end: settings.end, dimensions: ['campaign'] }),
      this.loadCosts(settings),
    ]);
    const rows = new Map<string, FunnelMetrics>();
    const counts = new Map<string, FunnelCounts>();
    for (const row of result.rows.campaign ?? []) {
      const id = (row.key as { id?: Types.ObjectId | null })?.id;
      if (!id) continue;
      counts.set(String(id), addFunnel(counts.get(String(id)) ?? EMPTY_FUNNEL, row.counts));
    }
    const ids = new Set([...counts.keys(), ...(clicks.byKey.campaign?.keys() ?? []), ...costs.map((cost) => String(cost.campaign))]);
    for (const id of ids) {
      const click = clicks.byKey.campaign?.get(id);
      const spend = allocateCost(costs.filter((cost) => String(cost.campaign) === id), this.span(settings));
      rows.set(id, deriveMetrics({ ...(counts.get(id) ?? EMPTY_FUNNEL), clicks: click?.clicks ?? 0, visitors: click?.visitors ?? 0 }, spend));
    }
    return { settings, rows };
  }

  async linkRows(query: ReportQuery, campaign: Types.ObjectId | null, now = new Date()): Promise<Map<string, FunnelMetrics>> {
    const settings = this.settings(query, now);
    const excluded = await this.funnel.excluded(settings.includeInternal);
    const [result, clicks, costs] = await Promise.all([
      this.funnel.execute({ ...this.base(settings, excluded.users, now), dimensions: ['link'], model: 'last', match: campaign ? { campaign } : undefined }),
      this.funnel.clicks({ start: settings.start, end: settings.end, dimensions: ['link'], match: campaign ? { campaign } : undefined }),
      this.loadCosts(settings, campaign),
    ]);
    const rows = new Map<string, FunnelMetrics>();
    const counts = new Map((result.rows.link ?? []).filter((row) => row.key).map((row) => [String(row.key), row.counts]));
    const ids = new Set([...counts.keys(), ...(clicks.byKey.link?.keys() ?? [])]);
    for (const id of ids) {
      if (id === 'null') continue;
      const click = clicks.byKey.link?.get(id);
      const spend = allocateCost(costs.filter((cost) => cost.link && String(cost.link) === id), this.span(settings));
      rows.set(id, deriveMetrics({ ...(counts.get(id) ?? EMPTY_FUNNEL), clicks: click?.clicks ?? 0, visitors: click?.visitors ?? 0 }, spend));
    }
    return rows;
  }

  async itemRows(query: ReportQuery, now = new Date()): Promise<Map<string, FunnelMetrics>> {
    const settings = this.settings(query, now);
    const excluded = await this.funnel.excluded(settings.includeInternal);
    const dimensions: MarketingDimension[] = ['content', 'audience'];
    const [result, clicks] = await Promise.all([
      this.funnel.execute({ ...this.base(settings, excluded.users, now), dimensions, model: 'last' }),
      this.funnel.clicks({ start: settings.start, end: settings.end, dimensions }),
    ]);
    const rows = new Map<string, FunnelMetrics>();
    for (const dimension of dimensions) {
      const counts = new Map((result.rows[dimension] ?? []).filter((row) => row.key).map((row) => [String(row.key), row.counts]));
      const ids = new Set([...counts.keys(), ...(clicks.byKey[dimension]?.keys() ?? [])]);
      for (const id of ids) {
        if (id === 'null') continue;
        const click = clicks.byKey[dimension]?.get(id);
        rows.set(id, deriveMetrics({ ...(counts.get(id) ?? EMPTY_FUNNEL), clicks: click?.clicks ?? 0, visitors: click?.visitors ?? 0 }, 0));
      }
    }
    return rows;
  }

  private base(settings: Settings, excludeUsers: Types.ObjectId[] | null, now: Date) {
    return { start: settings.start, end: settings.end, windowDays: settings.windowDays, model: settings.model, excludeUsers, now };
  }

  private span(settings: Settings) {
    return { from: settings.days[0], to: settings.days[settings.days.length - 1] };
  }

  private async loadCosts(settings: Settings, campaign: Types.ObjectId | null = null, days = settings.days) {
    return this.costModel
      .find({
        voidedAt: null,
        from: { $lte: days[days.length - 1] },
        to: { $gte: days[0] },
        ...(campaign ? { campaign } : {}),
      })
      .select('campaign link from to amountMinor')
      .lean();
  }

  private async build(settings: Settings, dimensions: MarketingDimension[], campaign: Types.ObjectId | null, now: Date): Promise<MarketingReport> {
    const excluded = await this.funnel.excluded(settings.includeInternal);
    const campaignMatch = campaign ? { [settings.model === 'first' ? 'firstCampaign' : 'campaign']: campaign } : undefined;
    const clickMatch = campaign ? { campaign } : undefined;
    const previousSpan = { from: settings.previousDays[0], to: settings.previousDays[settings.previousDays.length - 1] };

    const [current, previous, clicks, previousClicks, costs, previousCosts] = await Promise.all([
      this.funnel.execute({ ...this.base(settings, excluded.users, now), dimensions, match: campaignMatch, daily: true, journeys: !campaign }),
      this.funnel.execute({ ...this.base(settings, excluded.users, now), start: settings.previousStart, end: settings.previousEnd, dimensions: [], match: campaignMatch }),
      this.funnel.clicks({ start: settings.start, end: settings.end, dimensions, match: clickMatch }),
      this.funnel.clicks({ start: settings.previousStart, end: settings.previousEnd, dimensions: [], match: clickMatch }),
      this.loadCosts(settings, campaign),
      this.loadCosts(settings, campaign, settings.previousDays),
    ]);

    const links = await this.linkModel.find({ ...(campaign ? { campaign } : {}) }).select('slug title source medium content audience campaign').lean();
    const labels = await this.labels(current.rows, links);
    const span = this.span(settings);

    const costOf = (dimension: MarketingDimension, key: string): number => {
      const linkOf = (id: Types.ObjectId | null) => (id ? links.find((link) => link._id.equals(id)) : undefined);
      const singleSource = (campaignId: Types.ObjectId) => {
        const sources = new Set(links.filter((link) => link.campaign.equals(campaignId)).map((link) => link.source));
        return sources.size === 1 ? [...sources][0] : null;
      };
      const relevant = costs.filter((cost) => {
        switch (dimension) {
          case 'campaign':
            return String(cost.campaign) === key;
          case 'link':
            return cost.link != null && String(cost.link) === key;
          case 'source': {
            const source = cost.link ? linkOf(cost.link)?.source : singleSource(cost.campaign);
            return source === key;
          }
          default:
            return false;
        }
      });
      return allocateCost(relevant, span);
    };

    const report: ReportDimension[] = dimensions.map((dimension) => {
      const all = (current.rows[dimension] ?? []).map((row) => this.toRow(dimension, row, labels, clicks.byKey[dimension], costOf));
      return { dimension, rows: all.slice(0, MARKETING_TOP_ROWS), truncated: all.length > MARKETING_TOP_ROWS };
    });

    const byDay = new Map(current.daily.map((row) => [row.day, row]));
    return {
      from: span.from,
      to: span.to,
      previousFrom: previousSpan.from,
      previousTo: previousSpan.to,
      windowDays: settings.windowDays,
      model: settings.model,
      totals: deriveMetrics({ ...current.total, ...clicks.total }, allocateCost(costs, span)),
      previous: deriveMetrics({ ...previous.total, ...previousClicks.total }, allocateCost(previousCosts, previousSpan)),
      daily: settings.days.map((day) => byDay.get(day) ?? { day, signups: 0, attributed: 0, customers: 0 }),
      dimensions: report,
      journeys: current.journeys,
      lastOnly: settings.model === 'first' ? LAST_ONLY_DIMENSIONS.filter((dimension) => dimensions.includes(dimension)) : [],
      internalUsers: excluded.internalUsers,
    };
  }

  private toRow(
    dimension: MarketingDimension,
    row: FunnelRow,
    labels: Map<string, { label: string; detail: string | null }>,
    clicks: Map<string, { clicks: number; visitors: number }> | undefined,
    costOf: (dimension: MarketingDimension, key: string) => number,
  ): ReportRow {
    const { key, label, detail, registered } = describeKey(dimension, row.key, labels);
    const click = clicks?.get(clickKey(dimension, row.key));
    return {
      key,
      label,
      detail,
      registered,
      metrics: deriveMetrics({ ...row.counts, clicks: click?.clicks ?? 0, visitors: click?.visitors ?? 0 }, key === 'none' ? 0 : costOf(dimension, key)),
    };
  }

  private async labels(rows: Partial<Record<MarketingDimension, FunnelRow[]>>, links: (CampaignLink & { _id: Types.ObjectId })[]) {
    const out = new Map<string, { label: string; detail: string | null }>();
    const campaignIds = (rows.campaign ?? []).map((row) => (row.key as { id?: Types.ObjectId })?.id).filter(Boolean) as Types.ObjectId[];
    const itemIds = [...(rows.content ?? []), ...(rows.audience ?? [])].map((row) => row.key).filter((key) => key instanceof Types.ObjectId) as Types.ObjectId[];
    const [campaigns, items] = await Promise.all([
      campaignIds.length ? this.campaignModel.find({ _id: { $in: campaignIds } }).select('name code').lean() : [],
      itemIds.length ? this.itemModel.find({ _id: { $in: itemIds } }).select('name code kind').lean() : [],
    ]);
    for (const row of campaigns) out.set(String(row._id), { label: row.name, detail: row.code });
    for (const row of items) out.set(String(row._id), { label: row.name, detail: row.code });
    for (const row of links) out.set(String(row._id), { label: row.title || row.slug, detail: row.slug });
    return out;
  }
}

function clickKey(dimension: MarketingDimension, key: DimensionKey): string {
  if (dimension === 'campaign') return String((key as { id?: unknown })?.id ?? 'null');
  return String(key ?? 'null');
}

export function describeKey(
  dimension: MarketingDimension,
  key: DimensionKey,
  labels: Map<string, { label: string; detail: string | null }>,
): { key: string; label: string | null; detail: string | null; registered: boolean } {
  if (dimension === 'campaign') {
    const value = (key ?? {}) as { id?: Types.ObjectId | null; code?: string | null };
    if (value.id) {
      const known = labels.get(String(value.id));
      return { key: String(value.id), label: known?.label ?? value.code ?? null, detail: known?.detail ?? value.code ?? null, registered: true };
    }
    return value.code ? { key: `tag:${value.code}`, label: value.code, detail: null, registered: false } : { key: 'none', label: null, detail: null, registered: false };
  }
  if (dimension === 'page') {
    const value = (key ?? {}) as { kind?: string | null; slug?: string | null; cta?: string | null };
    if (!value.kind || !value.slug) return { key: 'none', label: null, detail: null, registered: false };
    return { key: `${value.kind}:${value.slug}:${value.cta ?? ''}`, label: value.slug, detail: value.cta ?? null, registered: true };
  }
  if (key == null) return { key: 'none', label: null, detail: null, registered: false };
  if (key instanceof Types.ObjectId) {
    const known = labels.get(String(key));
    return { key: String(key), label: known?.label ?? null, detail: known?.detail ?? null, registered: Boolean(known) };
  }
  return { key: String(key), label: String(key), detail: null, registered: true };
}
