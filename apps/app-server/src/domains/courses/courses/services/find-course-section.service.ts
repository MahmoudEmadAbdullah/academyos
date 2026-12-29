import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { CourseSection, CourseSectionDocument } from '../schemas/course-section.schema';

@Injectable()
export class FindCourseSectionService {
  constructor(
    @InjectModel(CourseSection.name) private readonly model: Model<CourseSectionDocument>,
  ) {}

  async execute(platformId: string, id: string, courseId?: string): Promise<CourseSectionDocument> {
    const query = resolveIdQuery(id);
    if (!query) throw new NotFoundException('القسم غير موجود');

    const section = await this.model.findOne({
      ...query,
      platform: new Types.ObjectId(platformId),
      ...(courseId ? { course: new Types.ObjectId(courseId) } : {}),
      deleted: false,
    });

    if (!section || !inScope(currentStaffScope(), section.course)) throw new NotFoundException('القسم غير موجود');
    return section;
  }
}
