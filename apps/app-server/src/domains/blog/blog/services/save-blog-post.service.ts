import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { assertSpace, objectIdOr404 } from '../utils/blog-space.util';
import { derivedFields } from './create-blog-post.service';
import { BlogContentInput, PrepareBlogContentService } from './prepare-blog-content.service';
import { BlogErrorCode } from '@academyos/enums';

export const isLive = (post: Pick<BlogPost, 'publishedAt'>): boolean => Boolean(post.publishedAt);

@Injectable()
export class SaveBlogPostService {
  constructor(
    @InjectModel(BlogPost.name) private readonly model: Model<BlogPostDocument>,
    private readonly prepareBlogContentService: PrepareBlogContentService,
  ) {}

  async execute(space: string, id: string, userId: string | null, revision: number, input: BlogContentInput): Promise<BlogPostDocument> {
    assertSpace(space);
    const _id = objectIdOr404(id);
    const post = await this.model.findOne({ _id, space, deleted: false });
    if (!post) throw new NotFoundException('المقالة غير موجودة');

    const content = await this.prepareBlogContentService.execute(space, input);
    const user = userId ? new Types.ObjectId(userId) : null;
    const $set = isLive(post)
      ? { draft: { ...content, savedAt: new Date(), savedBy: user }, updatedBy: user }
      : { ...content, ...derivedFields(content), draft: null, updatedBy: user };

    const saved = await this.model.findOneAndUpdate({ _id, space, deleted: false, revision }, { $set, $inc: { revision: 1 } }, { new: true });
    if (!saved) {
      throw new ConflictException({
        code: BlogErrorCode.DRAFT_CONFLICT,
        message: 'تم تعديل المقالة من مكان آخر بعد فتحها. يُرجى تحديث الصفحة لرؤية آخر نسخة.',
      });
    }
    return saved;
  }
}
