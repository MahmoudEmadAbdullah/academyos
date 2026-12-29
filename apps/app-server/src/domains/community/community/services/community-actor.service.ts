import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { COMMUNITY_MIN_ACCOUNT_AGE_MS } from 'src/shared/constants';
import { CommunityMember, CommunityMemberDocument } from '../schemas';
import { isBanned } from '../utils/community.util';
import { CommunityAccess, ResolveCommunityAccessService } from './resolve-community-access.service';

export interface CommunityActor {
  userId: string;
  member: CommunityMemberDocument;
  memberId: string;
  access: CommunityAccess;
}

@Injectable()
export class CommunityActorService {
  constructor(
    @InjectModel(CommunityMember.name) private readonly memberModel: Model<CommunityMemberDocument>,
    private readonly resolveCommunityAccessService: ResolveCommunityAccessService,
  ) {}

  async execute(userId: string, need: 'read' | 'write', options: { allowInactive?: boolean } = {}): Promise<CommunityActor> {
    const access = await this.resolveCommunityAccessService.execute(userId);
    if (access.level === 'none') {
      throw new ForbiddenException({ code: 'COMMUNITY_NO_ACCESS', message: 'المجتمع متاح لأصحاب المنصّات وفرق عملهم' });
    }

    const member = await this.ensureMember(userId);

    if (need === 'write') {
      if (access.level !== 'write') {
        throw new ForbiddenException({ code: 'COMMUNITY_READ_ONLY', message: 'يتيح لك دورك في المنصّة قراءة المجتمع فقط' });
      }
      if (isBanned(member.ban, new Date())) {
        throw new ForbiddenException({
          code: 'COMMUNITY_BANNED',
          message: 'لا يمكنك المشاركة في المجتمع حاليًّا',
          details: { until: member.ban?.permanent ? null : member.ban?.until?.toISOString() ?? null },
        });
      }
      if (!access.staff && access.joinedAt && Date.now() - access.joinedAt.getTime() < COMMUNITY_MIN_ACCOUNT_AGE_MS) {
        throw new ForbiddenException({ code: 'COMMUNITY_ACCOUNT_TOO_NEW', message: 'يمكنك المشاركة في المجتمع بعد مرور يوم على إنشاء حسابك' });
      }
      if (!options.allowInactive) this.assertSubscription({ access } as CommunityActor, false);
    }

    return { userId, member, memberId: String(member._id), access };
  }

  assertSubscription(actor: Pick<CommunityActor, 'access'>, categoryOpen: boolean): void {
    if (actor.access.subscriptionActive || categoryOpen) return;
    throw new ForbiddenException({ code: 'COMMUNITY_SUBSCRIPTION_REQUIRED', message: 'جدّد اشتراك منصّتك للمشاركة في المجتمع. ما زال بإمكانك القراءة.' });
  }

  private async ensureMember(userId: string): Promise<CommunityMemberDocument> {
    const user = new Types.ObjectId(userId);
    try {
      return await this.memberModel.findOneAndUpdate({ user }, { $setOnInsert: { user } }, { upsert: true, new: true });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      return (await this.memberModel.findOne({ user }))!;
    }
  }
}
