import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Instructor, InstructorDocument } from '../schemas/instructor.schema';
import { SaveInstructorService } from './save-instructor.service';

@Injectable()
export class LinkTeacherInstructorService {
  private readonly logger = new Logger(LinkTeacherInstructorService.name);

  constructor(
    @InjectModel(Instructor.name) private readonly model: Model<InstructorDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly saveInstructorService: SaveInstructorService,
  ) {}

  async ensure(platformId: string, input: { instructor?: string | null; name: string }): Promise<InstructorDocument> {
    if (input.instructor) {
      const found = Types.ObjectId.isValid(input.instructor)
        ? await this.model.findOne({ _id: input.instructor, platform: new Types.ObjectId(platformId), deleted: false })
        : null;
      if (!found) throw new NotFoundException('ملف المدرّس غير موجود');
      return found;
    }
    return this.saveInstructorService.execute(platformId, { name: input.name });
  }

  async assign(platformId: string, instructorId: Types.ObjectId, courseIds: string[]): Promise<void> {
    const platform = new Types.ObjectId(platformId);
    const ids = [...new Set(courseIds)].filter((id) => Types.ObjectId.isValid(id));
    if (ids.length !== courseIds.length) throw new BadRequestException('معرّف كورس غير صالح');
    if (!ids.length) return;

    const courses = await this.courseModel.find({ _id: { $in: ids }, platform, deleted: false }).select('instructors');
    if (courses.length !== ids.length) throw new NotFoundException('أحد الكورسات المختارة غير موجود');

    await this.courseModel.updateMany(
      { _id: { $in: courses.map((course) => course._id) }, platform },
      { $set: { instructors: [instructorId] } },
    );
  }

  async link(platformId: string, instructorId: Types.ObjectId | string, userId: string): Promise<void> {
    const platform = new Types.ObjectId(platformId);
    const user = new Types.ObjectId(userId);
    await this.model.updateMany({ platform, user, _id: { $ne: new Types.ObjectId(instructorId) } }, { $set: { user: null } });
    const linked = await this.model.updateOne({ _id: instructorId, platform, deleted: false }, { $set: { user } });
    if (!linked.matchedCount) this.logger.warn(`ملف المدرّس اتمسح قبل التفعيل · instructor=${String(instructorId)}`);
  }
}
