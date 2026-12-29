import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseCategory, CourseCategoryDocument } from '../schemas/course-category.schema';
import { uniqueCategoryIds } from '../utils/category.util';
import { CATEGORY_LIMITS } from '@academyos/constants';

@Injectable()
export class ReorderCourseCategoriesService {
  constructor(@InjectModel(CourseCategory.name) private readonly model: Model<CourseCategoryDocument>) {}

  async execute(platformId: string, parentId: string | null, ids: string[]): Promise<void> {
    const ordered = uniqueCategoryIds(ids).filter((id) => Types.ObjectId.isValid(id));
    if (ordered.length > CATEGORY_LIMITS.perPlatform) throw new BadRequestException('عدد التصنيفات أكبر من المسموح');
    if (parentId && !Types.ObjectId.isValid(parentId)) throw new BadRequestException('التصنيف الرئيسي غير صالح');
    if (!ordered.length) return;

    const platform = new Types.ObjectId(platformId);
    const parent = parentId ? new Types.ObjectId(parentId) : null;
    await this.model.bulkWrite(
      ordered.map((id, position) => ({
        updateOne: { filter: { _id: new Types.ObjectId(id), platform, parent, deleted: false }, update: { $set: { position } } },
      })),
    );
  }
}
