import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Platform, PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CommunityMember, CommunityMemberDocument, CommunityModerationLog, CommunityModerationLogDocument } from '../schemas';
import { normalizeCommunityBody, normalizeCommunityLine, normalizeProfileLink } from '../utils/community.util';
import { ApplyProfileVerdictService } from './apply-profile-verdict.service';
import { CommunityActorService } from './community-actor.service';
import { QueueCommunityModerationService } from './queue-community-moderation.service';
import { COMMUNITY_LIMITS, COMMUNITY_PROFILE_LIMITS } from '@academyos/constants';

export interface SaveCommunityProfileInput {
  displayName?: string | null;
  showcasePlatform?: string | null;
  headline?: string | null;
  bio?: string | null;
  links?: Array<{ kind: string; url: string }> | null;
}

@Injectable()
export class SaveCommunityProfileService {
  constructor(
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
    private readonly actorService: CommunityActorService,
    private readonly queue: QueueCommunityModerationService,
    private readonly applyProfile: ApplyProfileVerdictService,
  ) {}

  async execute(userId: string, input: SaveCommunityProfileInput): Promise<void> {
    const actor = await this.actorService.execute(userId, 'read');
    const set: Record<string, unknown> = {};

    if (input.displayName !== undefined) {
      const name = input.displayName ? normalizeCommunityLine(input.displayName) : '';
      if (name && (name.length < COMMUNITY_LIMITS.displayName.min || name.length > COMMUNITY_LIMITS.displayName.max)) {
        throw new BadRequestException(`يجب أن يكون الاسم بين ${COMMUNITY_LIMITS.displayName.min} و${COMMUNITY_LIMITS.displayName.max} حرفًا`);
      }
      set.displayName = name || null;
    }

    if (input.showcasePlatform !== undefined) {
      if (!input.showcasePlatform) set.showcasePlatform = null;
      else {
        const owned =
          isValidObjectId(input.showcasePlatform) &&
          (await this.platformModel.exists({ _id: new Types.ObjectId(input.showcasePlatform), owner: new Types.ObjectId(userId), deleted: false }));
        if (!owned) throw new BadRequestException('يمكنك عرض منصّة تملكها فقط');
        set.showcasePlatform = new Types.ObjectId(input.showcasePlatform);
      }
    }

    if (Object.keys(set).length) await this.memberModel.updateOne({ _id: actor.member._id }, { $set: set });

    const textual = input.headline !== undefined || input.bio !== undefined || input.links !== undefined;
    if (!textual) return;

    const writer = await this.actorService.execute(userId, 'write');
    const base = writer.member.profileReview && writer.member.profileReview.state !== 'rejected' ? writer.member.profileReview : writer.member;
    const headline = input.headline !== undefined ? normalizeCommunityLine(input.headline ?? '') || null : (base.headline ?? null);
    const bio = input.bio !== undefined ? normalizeCommunityBody(input.bio ?? '') || null : (base.bio ?? null);
    if (headline && headline.length > COMMUNITY_PROFILE_LIMITS.headline) throw new BadRequestException(`يجب ألا يزيد العنوان المهني على ${COMMUNITY_PROFILE_LIMITS.headline} حرفًا`);
    if (bio && bio.length > COMMUNITY_PROFILE_LIMITS.bio) throw new BadRequestException(`يجب ألا تزيد النبذة على ${COMMUNITY_PROFILE_LIMITS.bio} حرف`);

    let links = base.links ?? [];
    if (input.links !== undefined) {
      const rows = (input.links ?? []).filter((row) => row && String(row.url ?? '').trim());
      if (rows.length > COMMUNITY_PROFILE_LIMITS.links) throw new BadRequestException(`يمكنك إضافة ${COMMUNITY_PROFILE_LIMITS.links} روابط بحدّ أقصى`);
      links = rows.map((row) => {
        const url = normalizeProfileLink(row.kind, row.url);
        if (!url) throw new BadRequestException('أحد الروابط غير صالح أو لا يطابق نوعه');
        return { kind: row.kind as (typeof links)[number]['kind'], url };
      });
    }

    const current = writer.member;
    const same =
      headline === (current.headline ?? null) &&
      bio === (current.bio ?? null) &&
      JSON.stringify(links.map((row) => [row.kind, row.url])) === JSON.stringify((current.links ?? []).map((row) => [row.kind, row.url]));
    if (same) {
      if (current.profileReview) await this.memberModel.updateOne({ _id: current._id }, { $set: { profileReview: null } });
      return;
    }

    if (!writer.access.staff) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const today = await this.logModel.countDocuments({ targetType: 'member', target: current._id, action: 'profile_submit', createdAt: { $gte: since } });
      if (today >= COMMUNITY_PROFILE_LIMITS.editsPerDay) {
        throw new HttpException({ code: 'COMMUNITY_RATE_LIMITED', message: 'وصلت إلى الحدّ المسموح من تعديلات الملف اليوم. يُرجى المحاولة غدًا.' }, HttpStatus.TOO_MANY_REQUESTS);
      }
    }

    await this.memberModel.updateOne({ _id: current._id }, { $set: { profileReview: { headline, bio, links, state: 'pending', moderation: {}, at: new Date() } } });
    await this.logModel.create({ targetType: 'member', target: current._id, member: current._id, action: 'profile_submit', by: 'system' });

    if (writer.access.staff) await this.applyProfile.execute({ member: String(current._id), action: 'approve', by: 'system', note: 'فريق أكاديمي أو إس' });
    else await this.queue.profile(current._id);
  }
}
