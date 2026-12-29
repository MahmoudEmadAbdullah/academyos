import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CourseSection, CourseSectionDocument } from '../schemas/course-section.schema';
import { CreateCourseSectionDto } from '../dto/course.dto';
import { FindCourseSectionService } from './find-course-section.service';
import { FindPlatformCourseService } from './find-platform-course.service';
import { NextCoursePositionService } from './next-course-position.service';

@Injectable()
export class CreateCourseSectionService {
  constructor(
    @InjectModel(CourseSection.name) private readonly model: Model<CourseSectionDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findCourseSectionService: FindCourseSectionService,
    private readonly nextCoursePositionService: NextCoursePositionService,
  ) {}

  async execute(
    platformId: string,
    courseId: string,
    data: CreateCourseSectionDto,
  ): Promise<CourseSectionDocument> {
    const course = await this.findPlatformCourseService.execute(platformId, courseId);

    let parent: CourseSectionDocument | null = null;
    if (data.parent) {
      parent = await this.findCourseSectionService.execute(platformId, data.parent, String(course._id));
      if (parent.parent) throw new BadRequestException('يمكن تقسيم الأقسام مرّة واحدة فقط');
    }

    const parentId = (parent?._id as never) ?? null;

    return this.model.create({
      platform: course.platform,
      course: course._id,
      parent: parentId,
      title: data.title.trim(),
      position: await this.nextCoursePositionService.execute(course._id as never, parentId),
    });
  }
}
