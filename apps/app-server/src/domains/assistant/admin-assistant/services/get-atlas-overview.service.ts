import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OVERVIEW_TIMEZONE, fillSeries, resolveOverviewRange, startOfCairoDay, sum } from 'src/shared/utils/day-series.util';
import { loadInternalScope, notIn } from 'src/shared/utils/internal-scope.util';
import { AssistantConversation, AssistantConversationDocument } from '../../assistant/schemas/assistant-conversation.schema';
import { AssistantMessage, AssistantMessageDocument } from '../../assistant/schemas/assistant-message.schema';
import { AtlasPricing, atlasPricing, estimateCost } from '../utils/atlas-cost.util';

export interface AtlasOverviewMetric {
  key: string;
  total: number;
  previous: number;
  series: number[];
}

export interface AtlasModelShare {
  model: string;
  tokens: number;
  costUsd: number | null;
}

export interface AtlasPlatformUsage {
  platform: string;
  conversations: number;
  messages: number;
  tokens: number;
  costUsd: number | null;
}

export interface AtlasOverview {
  days: string[];
  metrics: AtlasOverviewMetric[];
  costUsd: number | null;
  previousCostUsd: number | null;
  pricing: AtlasPricing | null;
  activePlatforms: number;
  activeUsers: number;
  models: AtlasModelShare[];
  topPlatforms: AtlasPlatformUsage[];
  internalPlatforms: number;
  internalUsers: number;
}

type DayRow = { _id: string; tokens: number; prompt: number; completion: number; messages: number };
const TOP_PLATFORMS = 10;

@Injectable()
export class GetAtlasOverviewService {
  constructor(
    @InjectModel(AssistantMessage.name) private readonly messageModel: Model<AssistantMessageDocument>,
    @InjectModel(AssistantConversation.name) private readonly conversationModel: Model<AssistantConversationDocument>,
  ) {}

  async execute(input: { from?: string | null; to?: string | null; includeInternal?: boolean | null }): Promise<AtlasOverview> {
    const { days, previousDays } = resolveOverviewRange(input.from, input.to, new Date());
    const pricing = atlasPricing();

    const internal = await loadInternalScope(this.messageModel.db);
    const teamConversation =
      input.includeInternal || (!internal.platforms.length && !internal.users.length)
        ? null
        : { $or: [{ platform: { $in: internal.platforms } }, { user: { $in: internal.users } }] };
    const teamIds = teamConversation ? (await this.conversationModel.find(teamConversation).select('_id').lean()).map((row) => row._id) : [];
    const withoutTeam = notIn('conversation', teamIds);
    const conversationsWithoutTeam = notIn('_id', teamIds);

    const start = startOfCairoDay(previousDays[0]);
    const currentStart = startOfCairoDay(days[0]);
    const end = new Date(startOfCairoDay(days[days.length - 1]).getTime() + 25 * 60 * 60 * 1000);
    const day = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: OVERVIEW_TIMEZONE } };
    const tokens = {
      tokens: { $sum: { $ifNull: ['$totalTokens', 0] } },
      prompt: { $sum: { $ifNull: ['$promptTokens', 0] } },
      completion: { $sum: { $ifNull: ['$completionTokens', 0] } },
    };

    const [byDay, started, models, byConversation] = await Promise.all([
      this.messageModel.aggregate<DayRow>([
        { $match: { ...withoutTeam, createdAt: { $gte: start, $lt: end } } },
        { $group: { _id: day, ...tokens, messages: { $sum: 1 } } },
      ]),
      this.conversationModel.aggregate<{ _id: string; value: number }>([
        { $match: { ...conversationsWithoutTeam, createdAt: { $gte: start, $lt: end } } },
        { $group: { _id: day, value: { $sum: 1 } } },
      ]),
      this.messageModel.aggregate<{ _id: string | null; tokens: number; prompt: number; completion: number }>([
        { $match: { ...withoutTeam, createdAt: { $gte: currentStart, $lt: end }, role: 'assistant' } },
        { $group: { _id: '$aiModel', ...tokens } },
        { $sort: { tokens: -1 } },
      ]),
      this.messageModel.aggregate<{ _id: unknown; tokens: number; prompt: number; completion: number; messages: number }>([
        { $match: { ...withoutTeam, createdAt: { $gte: currentStart, $lt: end } } },
        { $group: { _id: '$conversation', ...tokens, messages: { $sum: 1 } } },
      ]),
    ]);

    const metric = (key: string, pick: (row: DayRow) => number): AtlasOverviewMetric => {
      const values = byDay.map((row) => ({ _id: row._id, value: pick(row) }));
      const series = fillSeries(days, values);
      return { key, total: sum(series), previous: sum(fillSeries(previousDays, values)), series };
    };
    const prompt = metric('promptTokens', (row) => row.prompt);
    const completion = metric('completionTokens', (row) => row.completion);
    const conversations: AtlasOverviewMetric = {
      key: 'conversations',
      total: sum(fillSeries(days, started)),
      previous: sum(fillSeries(previousDays, started)),
      series: fillSeries(days, started),
    };

    const owners = await this.conversationModel
      .find({ _id: { $in: byConversation.map((row) => row._id) } })
      .select('platform user')
      .lean();
    const ownerOf = new Map(owners.map((row) => [String(row._id), { platform: String(row.platform), user: String(row.user) }]));

    const platforms = new Map<string, { conversations: number; messages: number; tokens: number; prompt: number; completion: number }>();
    const users = new Set<string>();
    for (const row of byConversation) {
      const owner = ownerOf.get(String(row._id));
      if (!owner) continue;
      users.add(owner.user);
      const total = platforms.get(owner.platform) ?? { conversations: 0, messages: 0, tokens: 0, prompt: 0, completion: 0 };
      total.conversations += 1;
      total.messages += row.messages;
      total.tokens += row.tokens;
      total.prompt += row.prompt;
      total.completion += row.completion;
      platforms.set(owner.platform, total);
    }

    return {
      days,
      metrics: [metric('tokens', (row) => row.tokens), prompt, completion, metric('messages', (row) => row.messages), conversations],
      costUsd: estimateCost(prompt.total, completion.total, pricing),
      previousCostUsd: estimateCost(prompt.previous, completion.previous, pricing),
      pricing,
      activePlatforms: platforms.size,
      activeUsers: users.size,
      models: models.map((row) => ({ model: row._id || 'unknown', tokens: row.tokens, costUsd: estimateCost(row.prompt, row.completion, pricing) })),
      topPlatforms: [...platforms.entries()]
        .sort((a, b) => b[1].tokens - a[1].tokens)
        .slice(0, TOP_PLATFORMS)
        .map(([platform, total]) => ({
          platform,
          conversations: total.conversations,
          messages: total.messages,
          tokens: total.tokens,
          costUsd: estimateCost(total.prompt, total.completion, pricing),
        })),
      internalPlatforms: internal.platforms.length,
      internalUsers: internal.users.length,
    };
  }
}
