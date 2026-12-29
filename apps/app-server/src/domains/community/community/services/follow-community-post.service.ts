import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { CommunityFollow, CommunityFollowDocument, CommunityPost, CommunityPostDocument } from '../schemas';
import { CommunityActorService } from './community-actor.service';
import { RecomputeCommunityCountsService } from './recompute-community-counts.service';

@Injectable()
export class FollowCommunityPostService {
  constructor(
    @InjectModel(CommunityFollow.name) private readonly followModel: Model<CommunityFollowDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    private readonly actorService: CommunityActorService,
    private readonly recompute: RecomputeCommunityCountsService,
  ) {}

  async execute(userId: string, postId: string, follow: boolean): Promise<boolean> {
    const actor = await this.actorService.execute(userId, 'read');
    const post = isValidObjectId(postId) ? await this.postModel.findById(new Types.ObjectId(postId)).select('status') : null;
    if (!post || post.status !== 'published') throw new NotFoundException('المحتوى غير موجود');

    const filter = { member: actor.member._id, post: post._id };
    if (follow) await this.followModel.updateOne(filter, { $setOnInsert: filter }, { upsert: true }).catch(() => undefined);
    else await this.followModel.deleteOne(filter);
    await this.recompute.post(post._id);
    return follow;
  }
}
