import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseSection, CourseSectionDocument } from '../schemas/course-section.schema';
import { CourseItemRef } from '../dto/course.dto';
import { FindCourseSectionService } from './find-course-section.service';
import { FindLessonService } from './find-lesson.service';
import { NextCoursePositionService } from './next-course-position.service';
import { CourseItemType } from '@academyos/enums';

@Injectable()
export class MoveCourseItemService {
  constructor(
    @InjectModel(CourseSection.name) private readonly sectionModel: Model<CourseSectionDocument>,
    private readonly findCourseSectionService: FindCourseSectionService,
    private readonly findLessonService: FindLessonService,
    private readonly nextCoursePositionService: NextCoursePositionService,
  ) {}

  async execute(platformId: string, item: CourseItemRef, targetId: string | null): Promise<Types.ObjectId> {
    const doc =
      item.type === CourseItemType.LESSON
        ? await this.findLessonService.execute(platformId, item.id)
        : await this.findCourseSectionService.execute(platformId, item.id);

    const course = doc.course as Types.ObjectId;

    const target = targetId
      ? await this.findCourseSectionService.execute(platformId, targetId, String(course))
      : null;

    const targetObjectId = (target?._id as Types.ObjectId) ?? null;

    if (item.type === CourseItemType.SECTION) {
      await this.assertSectionFits(doc._id as Types.ObjectId, target);
    }

    const current = item.type === CourseItemType.LESSON ? doc.get('section') : doc.get('parent');
    if (String(current ?? null) === String(targetObjectId)) return course;

    const position = await this.nextCoursePositionService.execute(course, targetObjectId);

    doc.set(item.type === CourseItemType.LESSON ? 'section' : 'parent', targetObjectId);
    doc.set('position', position);
    await doc.save();
    return course;
  }

  private async assertSectionFits(
    sectionId: Types.ObjectId,
    target: CourseSectionDocument | null,
  ): Promise<void> {
    if (!target) return;

    if (String(target._id) === String(sectionId) || String(target.parent) === String(sectionId)) {
      throw new BadRequestException('لا يمكن نقل القسم إلى داخل نفسه');
    }

    if (target.parent) throw new BadRequestException('يمكن تقسيم الأقسام مرّة واحدة فقط');

    const hasSubsections = await this.sectionModel.exists({ parent: sectionId, deleted: false });
    if (hasSubsections) {
      throw new BadRequestException('يحتوي هذا القسم على أقسام فرعية، فلا يمكن نقله إلى داخل قسم آخر');
    }
  }
}
