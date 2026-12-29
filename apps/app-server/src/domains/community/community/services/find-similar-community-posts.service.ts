import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CommunityPost, CommunityPostDocument } from '../schemas';
import { communitySearchTerms } from '../utils/community.util';
import { CommunityActorService } from './community-actor.service';

@Injectable()
export class FindSimilarCommunityPostsService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    private readonly actorService: CommunityActorService,
  ) {}

  async execute(userId: string, text: string) {
    await this.actorService.execute(userId, 'read');
    const terms = communitySearchTerms(text);
    if (!terms || terms.length < 4) return [];
    const rows = await this.postModel
      .find({ status: 'published', $text: { $search: terms } }, { score: { $meta: 'textScore' } })
      .sort({ score: { $meta: 'textScore' } })
      .limit(5)
      .select('title counts.answers acceptedAnswer')
      .lean();
    return rows.map((row) => ({ _id: String(row._id), title: row.title, answers: row.counts?.answers ?? 0, solved: Boolean(row.acceptedAnswer) }));
  }
}
