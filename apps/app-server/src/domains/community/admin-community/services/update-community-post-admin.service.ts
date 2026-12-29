import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  CommunityCategory,
  CommunityCategoryDocument,
  CommunityModerationLog,
  CommunityModerationLogDocument,
  CommunityPost,
  CommunityPostDocument,
  type CommunityLogAction,
} from 'src/domains/community/community/schemas';
import { COMMUNITY_FEATURE_STATUSES, CommunityFeatureStatus } from '@academyos/constants';

export interface UpdateCommunityPostAdminInput {
  id: string;
  pinned?: boolean | null;
  locked?: boolean | null;
  category?: string | null;
  featureStatus?: CommunityFeatureStatus | null;
}

@Injectable()
export class UpdateCommunityPostAdminService {
  constructor(
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
  ) {}

  async execute(input: UpdateCommunityPostAdminInput, adminId: string) {
    const post = isValidObjectId(input.id) ? await this.postModel.findById(new Types.ObjectId(input.id)) : null;
    if (!post || post.status === 'removed') throw new NotFoundException('المحتوى غير موجود');

    const set: Record<string, unknown> = {};
    const actions: Array<{ action: CommunityLogAction; note: string | null }> = [];

    if (typeof input.pinned === 'boolean' && input.pinned !== post.pinned) {
      set.pinned = input.pinned;
      actions.push({ action: input.pinned ? 'pin' : 'unpin', note: null });
    }
    if (typeof input.locked === 'boolean' && input.locked !== post.locked) {
      set.locked = input.locked;
      actions.push({ action: input.locked ? 'lock' : 'unlock', note: null });
    }
    if (input.category) {
      const category = await this.categoryModel.findOne({ key: input.category }).select('_id key').lean();
      if (!category) throw new BadRequestException('يُرجى اختيار قسم صحيح');
      if (!category._id.equals(post.category)) {
        set.category = category._id;
        actions.push({ action: 'move', note: category.key });
      }
    }
    if (input.featureStatus) {
      if (post.kind !== 'feature') throw new BadRequestException('حالة الطلب متاحة لطلبات الميزات فقط');
      if (!(COMMUNITY_FEATURE_STATUSES as readonly string[]).includes(input.featureStatus)) throw new BadRequestException('حالة الطلب غير صالحة');
      if (input.featureStatus !== post.featureStatus) {
        set.featureStatus = input.featureStatus;
        actions.push({ action: 'feature_status', note: input.featureStatus });
      }
    }
    if (!actions.length) return post;

    const updated = await this.postModel.findOneAndUpdate({ _id: post._id }, { $set: set }, { new: true });
    await this.logModel.insertMany(
      actions.map(({ action, note }) => ({ targetType: 'post', target: post._id, member: post.author, action, by: 'admin', admin: new Types.ObjectId(adminId), note })),
    );
    return updated!;
  }
}
