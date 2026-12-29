import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  CommunityAnswer,
  CommunityAnswerDocument,
  CommunityComment,
  CommunityCommentDocument,
  CommunityPost,
  CommunityPostDocument,
} from '../schemas';
import { CommunityTargetType } from '@academyos/constants';

export type CommunityTargetDocument = CommunityPostDocument | CommunityAnswerDocument | CommunityCommentDocument;

@Injectable()
export class CommunityTargetsService {
  constructor(
    @InjectModel(CommunityPost.name) readonly posts: Model<CommunityPostDocument>,
    @InjectModel(CommunityAnswer.name) readonly answers: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityComment.name) readonly comments: Model<CommunityCommentDocument>,
  ) {}

  model(type: CommunityTargetType): Model<CommunityTargetDocument> {
    const models = { post: this.posts, answer: this.answers, comment: this.comments } as Record<CommunityTargetType, Model<CommunityTargetDocument>>;
    return models[type];
  }

  async find(type: CommunityTargetType, id: string): Promise<CommunityTargetDocument> {
    const row = isValidObjectId(id) ? await this.model(type).findById(new Types.ObjectId(id)) : null;
    if (!row || row.status === 'removed') throw new NotFoundException('المحتوى غير موجود');
    return row;
  }

  postOf(type: CommunityTargetType, row: CommunityTargetDocument): Types.ObjectId {
    return type === 'post' ? (row._id as Types.ObjectId) : (row as CommunityAnswerDocument | CommunityCommentDocument).post;
  }
}
