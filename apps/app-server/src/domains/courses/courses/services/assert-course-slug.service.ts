import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { COURSE_SLUG_PATTERN } from 'src/shared/constants';
import { Course, CourseDocument } from '../schemas/course.schema';

@Injectable()
export class AssertCourseSlugService {
  constructor(@InjectModel(Course.name) private readonly model: Model<CourseDocument>) {}

  async execute(platformId: string, raw: string, exceptCourse?: Types.ObjectId): Promise<string> {
    const slug = raw.trim().toLowerCase();

    if (!COURSE_SLUG_PATTERN.test(slug)) {
      throw new BadRequestException('يتكوّن الرابط من أحرف إنجليزية صغيرة وأرقام وشرطات فقط');
    }

    const taken = await this.model.exists({
      platform: new Types.ObjectId(platformId),
      slug,
      deleted: false,
      ...(exceptCourse ? { _id: { $ne: exceptCourse } } : {}),
    });

    if (taken) throw new ConflictException('هذا الرابط مستخدم في كورس آخر');
    return slug;
  }
}
