import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../schemas/course.schema';
import { CreateCourseDto } from '../dto/course.dto';
import { randomSlug, slugFromTitle } from '../utils/course-slug.util';
import { AssertCourseSlugService } from './assert-course-slug.service';
import { CourseEvents } from 'src/domains/events/events/emitters';

@Injectable()
export class CreateCourseService {
  constructor(
    @InjectModel(Course.name) private readonly model: Model<CourseDocument>,
    private readonly assertCourseSlugService: AssertCourseSlugService,
    private readonly courseEvents: CourseEvents,
  ) {}

  async execute(platformId: string, userId: string | null, data: CreateCourseDto): Promise<CourseDocument> {
    const platform = new Types.ObjectId(platformId);

    const slug = data.slug?.trim()
      ? await this.assertCourseSlugService.execute(platformId, data.slug)
      : await this.freeSlug(platform, slugFromTitle(data.title));

    const last = await this.model
      .findOne({ platform, deleted: false })
      .sort({ position: -1 })
      .select('position')
      .lean();

    try {
      const course = await this.model.create({
        platform,
        title: data.title.trim(),
        slug,
        description: data.description?.trim() || null,
        position: (last?.position ?? -1) + 1,
        instructors: (data.instructors ?? []).map((id) => new Types.ObjectId(id)),
        createdBy: userId ? new Types.ObjectId(userId) : null,
      });

      this.courseEvents.created({ _id: course._id as Types.ObjectId, platform }, userId);

      return course;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('هذا الرابط مستخدم في كورس آخر');
      }
      throw error;
    }
  }

  private async freeSlug(platform: Types.ObjectId, base: string): Promise<string> {
    for (let n = 1; n <= 20; n++) {
      const candidate = n === 1 ? base : `${base}-${n}`;
      const taken = await this.model.exists({ platform, slug: candidate, deleted: false });
      if (!taken) return candidate;
    }
    return randomSlug();
  }
}
