import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { CourseCategory, CourseCategoryDocument } from '../schemas/course-category.schema';
import { CourseStatus } from '@academyos/enums';

@Injectable()
export class DeleteCourseCategoryService {
  constructor(
    @InjectModel(CourseCategory.name) private readonly model: Model<CourseCategoryDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(platformId: string, id: string): Promise<{ hadPublished: boolean }> {
    const platform = new Types.ObjectId(platformId);
    const category = Types.ObjectId.isValid(id) ? await this.model.findOne({ _id: id, platform, deleted: false }) : null;
    if (!category) throw new NotFoundException('التصنيف غير موجود');

    if (await this.model.exists({ platform, parent: category._id, deleted: false })) {
      throw new ConflictException({
        code: 'CATEGORY_NOT_EMPTY',
        message: 'هذا التصنيف يحتوي على تصنيفات فرعية. يُرجى نقلها أو حذفها أولًا.',
      });
    }

    const hadPublished = Boolean(
      await this.courseModel.exists({ platform, categories: category._id, deleted: false, status: CourseStatus.PUBLISHED }),
    );
    await this.courseModel.updateMany({ platform, categories: category._id }, { $pull: { categories: category._id } });
    await this.model.updateOne({ _id: category._id, platform }, { $set: { deleted: true } });
    return { hadPublished };
  }
}
