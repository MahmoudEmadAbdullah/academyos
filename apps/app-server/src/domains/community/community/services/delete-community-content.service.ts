import { ForbiddenException, Injectable } from '@nestjs/common';
import { CommunityAnswerDocument, CommunityCommentDocument } from '../schemas';
import { CommunityActorService } from './community-actor.service';
import { CommunityTargetsService } from './community-targets.service';
import { RecomputeCommunityCountsService } from './recompute-community-counts.service';
import { CommunityTargetType } from '@academyos/constants';

@Injectable()
export class DeleteCommunityContentService {
  constructor(
    private readonly actorService: CommunityActorService,
    private readonly targets: CommunityTargetsService,
    private readonly recompute: RecomputeCommunityCountsService,
  ) {}

  async execute(userId: string, type: CommunityTargetType, id: string): Promise<void> {
    const actor = await this.actorService.execute(userId, 'read');
    const row = await this.targets.find(type, id);
    if (String(row.author) !== actor.memberId) throw new ForbiddenException('لا يمكنك حذف محتوى لا تملكه');

    await this.targets.model(type).updateOne({ _id: row._id }, { $set: { status: 'removed', revision: null } });

    if (type === 'answer') {
      const answer = row as CommunityAnswerDocument;
      await this.targets.posts.updateOne({ _id: answer.post, acceptedAnswer: answer._id }, { $set: { acceptedAnswer: null } });
      await this.recompute.post(answer.post);
    }
    if (type === 'comment') await this.recompute.answer((row as CommunityCommentDocument).answer);
    if (type !== 'comment') await this.recompute.member(row.author);
  }
}
