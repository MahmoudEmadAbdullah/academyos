import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Instructor, InstructorDocument } from '../schemas/instructor.schema';
import { uniqueIds } from '../utils/instructor.util';
import { INSTRUCTOR_LIMITS } from '@academyos/constants';

@Injectable()
export class SetCourseInstructorsService {
  constructor(
    @InjectModel(Instructor.name) private readonly model: Model<InstructorDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(platformId: string, courseId: string, ids: string[]): Promise<CourseDocument> {
    const platform = new Types.ObjectId(platformId);
    const wanted = await this.validate(platformId, ids);

    const course = Types.ObjectId.isValid(courseId)
      ? await this.courseModel.findOneAndUpdate(
          { _id: courseId, platform, deleted: false },
          { $set: { instructors: wanted.map((id) => new Types.ObjectId(id)) } },
          { new: true },
        )
      : null;
    if (!course) throw new NotFoundException('الكورس غير موجود');
    return course;
  }

  async validate(platformId: string, ids: string[]): Promise<string[]> {
    const wanted = uniqueIds(ids);
    if (!wanted.length) {
      throw new BadRequestException({ code: 'COURSE_INSTRUCTOR_REQUIRED', message: 'يُرجى اختيار مدرّس الكورس' });
    }
    if (wanted.length > INSTRUCTOR_LIMITS.perCourse) {
      throw new BadRequestException('لكل كورس مدرّس واحد فقط');
    }
    if (wanted.some((id) => !Types.ObjectId.isValid(id))) throw new BadRequestException('معرّف مدرّس غير صالح');

    const found = await this.model
      .find({ _id: { $in: wanted }, platform: new Types.ObjectId(platformId), deleted: false })
      .select('_id')
      .lean();
    if (found.length !== wanted.length) throw new NotFoundException('أحد المدرّسين المختارين غير موجود');
    return wanted;
  }
}
