import { currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { BadRequestException, Injectable, ForbiddenException } from '@nestjs/common';
import { CourseDocument } from '../schemas/course.schema';
import { UpdateCourseDto } from '../dto/course.dto';
import { AssertCourseSlugService } from './assert-course-slug.service';
import { FindPlatformCourseService } from './find-platform-course.service';
import { CourseStatus } from '@academyos/enums';

const COVER_PATTERN = /^(media|asset):\/\/\S+$/;

@Injectable()
export class UpdateCourseService {
  constructor(
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly assertCourseSlugService: AssertCourseSlugService,
  ) {}

  async execute(platformId: string, id: string, data: UpdateCourseDto): Promise<CourseDocument> {
    const course = await this.findPlatformCourseService.execute(platformId, id);
    const published = course.status === CourseStatus.PUBLISHED;

    if (data.title !== undefined) {
      if (!data.title.trim()) throw new BadRequestException('عنوان الكورس مطلوب');
      course.title = data.title.trim();
    }

    if (data.slug !== undefined && data.slug.trim().toLowerCase() !== course.slug) {
      course.slug = await this.assertCourseSlugService.execute(platformId, data.slug, course._id as never);
    }

    if (data.description !== undefined) course.description = data.description?.trim() || null;

    if (data.cover !== undefined) {
      if (data.cover !== null && !COVER_PATTERN.test(data.cover)) {
        throw new BadRequestException('يجب أن يكون الغلاف ملفًّا من مكتبة المنصّة');
      }
      course.cover = data.cover;
    }

    if (data.access !== undefined) {
      if (currentStaffScope() && data.access !== course.access) {
        throw new ForbiddenException('تغيير طريقة الوصول إلى الكورس متاح لإدارة المنصّة فقط.');
      }
      if (published && data.access === null) {
        throw new BadRequestException('الكورس منشور — يجب أن يبقى نوع الوصول محدّدًا');
      }
      course.access = data.access;
    }

    if (data.certificate !== undefined) course.certificate = data.certificate;

    return course.save();
  }
}
