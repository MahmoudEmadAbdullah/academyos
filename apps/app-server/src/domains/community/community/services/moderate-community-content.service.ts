import { Injectable, Logger } from '@nestjs/common';
import { isValidObjectId, Types } from 'mongoose';
import { AiService } from 'src/infra/ai/ai.service';
import { AiProviderType } from 'src/infra/ai/ai.types';
import { COMMUNITY_AI } from 'src/shared/constants';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CommunityAnswerDocument, CommunityCommentDocument, CommunityMember, CommunityMemberDocument, CommunityPostDocument } from '../schemas';
import { ApplyProfileVerdictService } from './apply-profile-verdict.service';
import { buildModerationPrompt, parseModerationReply } from '../utils/community.util';
import { ApplyCommunityVerdictService } from './apply-community-verdict.service';
import { CommunityTargetsService } from './community-targets.service';
import type { CommunityModerationMessage } from './queue-community-moderation.service';
import { COMMUNITY_TARGET_TYPES, CommunityTargetType } from '@academyos/constants';

@Injectable()
export class ModerateCommunityContentService {
  private readonly logger = new Logger(ModerateCommunityContentService.name);

  constructor(
    private readonly targets: CommunityTargetsService,
    private readonly applyVerdict: ApplyCommunityVerdictService,
    private readonly aiService: AiService,
    private readonly applyProfile: ApplyProfileVerdictService,
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
  ) {}

  async execute(raw: CommunityModerationMessage): Promise<void> {
    if (raw?.type === 'profile') {
      if (isValidObjectId(raw.id)) await this.profile(raw.id);
      return;
    }
    const message = raw as { type: CommunityTargetType; id: string };
    if (!message || !(COMMUNITY_TARGET_TYPES as readonly string[]).includes(message.type) || !isValidObjectId(message.id)) {
      this.logger.warn(`discarding malformed community moderation message · ${JSON.stringify(message)}`);
      return;
    }
        const row = (await this.targets.model(message.type).findById(new Types.ObjectId(message.id))) as
      | CommunityPostDocument
      | CommunityAnswerDocument
      | CommunityCommentDocument
      | null;
    if (!row) return;

    const revision = row.status !== 'pending' && 'revision' in row && row.revision?.state === 'pending';
    if (row.status !== 'pending' && !revision) return;

    const body = revision ? (row as CommunityPostDocument).revision!.body : row.body;
    const title = message.type === 'post' ? (revision ? ((row as CommunityPostDocument).revision!.title ?? (row as CommunityPostDocument).title) : (row as CommunityPostDocument).title) : null;
    const context = message.type === 'post' ? null : ((await this.targets.posts.findById((row as CommunityAnswerDocument).post).select('title').lean())?.title ?? null);

    let reply: unknown;
    try {
      const provider = process.env.ATLAS_PROVIDER === 'chatgpt' ? AiProviderType.CHATGPT : AiProviderType.DEEPSEEK;
      reply = await this.aiService.generateJson<unknown>({ prompt: buildModerationPrompt({ type: message.type, title, body, context }), provider });
    } catch (error) {
      await this.failed(message, revision, (error as Error).message);
      return;
    }

    const decision = parseModerationReply(reply);
    await this.applyVerdict.execute({
      type: message.type,
      id: message.id,
      action: decision.verdict,
      by: 'ai',
      reasonCode: decision.reasonCode,
      score: decision.score,
      note: decision.note,
      revision,
    });
  }

  private async profile(memberId: string): Promise<void> {
    const member = await this.memberModel.findById(new Types.ObjectId(memberId)).select('displayName profileReview');
    const review = member?.profileReview;
    if (!review || review.state !== 'pending') return;

    const body = [review.headline, review.bio, ...review.links.map((link) => link.url)].filter(Boolean).join('\n');
    if (!body.trim()) {
      await this.applyProfile.execute({ member: memberId, action: 'approve', by: 'system', note: 'ملف فاضي' });
      return;
    }

    let reply: unknown;
    try {
      const provider = process.env.ATLAS_PROVIDER === 'chatgpt' ? AiProviderType.CHATGPT : AiProviderType.DEEPSEEK;
      reply = await this.aiService.generateJson<unknown>({ prompt: buildModerationPrompt({ type: 'profile', title: member.displayName, body }), provider });
    } catch (error) {
      const row = await this.memberModel.findOneAndUpdate({ _id: member._id }, { $inc: { 'profileReview.moderation.attempts': 1 } }, { new: true }).lean();
      const attempts = Number(row?.profileReview?.moderation?.attempts ?? 0);
      this.logger.warn(`community profile moderation failed · ${memberId} · attempt ${attempts} · ${(error as Error).message}`);
      if (attempts >= COMMUNITY_AI.maxAttempts) await this.applyProfile.execute({ member: memberId, action: 'review', by: 'system', note: 'تعذّرت المراجعة الآلية' });
      return;
    }

    const decision = parseModerationReply(reply);
    await this.applyProfile.execute({ member: memberId, action: decision.verdict, by: 'ai', reasonCode: decision.reasonCode, score: decision.score, note: decision.note });
  }

  private async failed(message: { type: CommunityTargetType; id: string }, revision: boolean, reason: string) {
    const field = revision ? 'revision.moderation.attempts' : 'moderation.attempts';
    const row = await this.targets.model(message.type).findOneAndUpdate({ _id: new Types.ObjectId(message.id) }, { $inc: { [field]: 1 } }, { new: true }).lean();
    const attempts = Number((revision ? (row as { revision?: { moderation?: { attempts?: number } } })?.revision?.moderation?.attempts : row?.moderation?.attempts) ?? 0);
    this.logger.warn(`community moderation failed · ${message.type} ${message.id} · attempt ${attempts} · ${reason}`);
    if (attempts >= COMMUNITY_AI.maxAttempts) {
      await this.applyVerdict.execute({ type: message.type, id: message.id, action: 'review', by: 'system', revision, note: 'تعذّرت المراجعة الآلية' });
    }
  }
}
