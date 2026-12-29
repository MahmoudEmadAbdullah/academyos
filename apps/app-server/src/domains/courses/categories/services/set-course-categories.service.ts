import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { CourseCategory, CourseCategoryDocument } from '../schemas/course-category.schema';
import { uniqueCategoryIds } from '../utils/category.util';
import { CATEGORY_LIMITS } from '@academyos/constants';

@Injectable()
export class SetCourseCategoriesService {
  constructor(
    @InjectModel(CourseCategory.name) private readonly model: Model<CourseCategoryDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(platformId: string, courseId: string, ids: readonly string[]): Promise<CourseDocument> {
    const wanted = await this.validate(platformId, ids);
    const course = Types.ObjectId.isValid(courseId)
      ? await this.courseModel.findOneAndUpdate(
          { _id: courseId, platform: new Types.ObjectId(platformId), deleted: false },
          { $set: { categories: wanted.map((id) => new Types.ObjectId(id)) } },
          { new: true },
        )
      : null;
    if (!course) throw new NotFoundException('الكورس غير موجود');
    return course;
  }

  async validate(platformId: string, ids: readonly string[]): Promise<string[]> {
    const wanted = uniqueCategoryIds(ids);
    if (wanted.length > CATEGORY_LIMITS.perCourse) {
      throw new BadRequestException(`يمكن ربط الكورس بـ${CATEGORY_LIMITS.perCourse} تصنيفات بحدّ أقصى`);
    }
    if (wanted.some((id) => !Types.ObjectId.isValid(id))) throw new BadRequestException('معرّف تصنيف غير صالح');

    const found = wanted.length
      ? await this.model.countDocuments({ _id: { $in: wanted }, platform: new Types.ObjectId(platformId), deleted: false })
      : 0;
    if (found !== wanted.length) throw new NotFoundException('أحد التصنيفات المختارة غير موجود');
    return wanted;
  }

  async executeMany(platformId: string, courseIds: readonly string[], ids: readonly string[]): Promise<number> {
    const wanted = await this.validate(platformId, ids);
    const courses = uniqueCategoryIds(courseIds);
    if (!courses.length) return 0;
    if (courses.length > CATEGORY_LIMITS.bulkCourses) {
      throw new BadRequestException(`يمكن نقل ${CATEGORY_LIMITS.bulkCourses} كورسًا بحدّ أقصى في المرّة الواحدة`);
    }
    if (courses.some((id) => !Types.ObjectId.isValid(id))) throw new BadRequestException('معرّف كورس غير صالح');

    const filter = { _id: { $in: courses.map((id) => new Types.ObjectId(id)) }, platform: new Types.ObjectId(platformId), deleted: false };
    const found = await this.courseModel.countDocuments(filter);
    if (found !== courses.length) throw new NotFoundException('أحد الكورسات المختارة غير موجود');

    await this.courseModel.updateMany(filter, { $set: { categories: wanted.map((id) => new Types.ObjectId(id)) } });
    return courses.length;
  }
}
