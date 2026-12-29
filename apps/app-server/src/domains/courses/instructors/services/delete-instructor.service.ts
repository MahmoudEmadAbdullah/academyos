import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Instructor, InstructorDocument } from '../schemas/instructor.schema';
import { CourseStatus } from '@academyos/enums';

@Injectable()
export class DeleteInstructorService {
  constructor(
    @InjectModel(Instructor.name) private readonly model: Model<InstructorDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(platformId: string, id: string): Promise<{ hadPublished: boolean }> {
    const platform = new Types.ObjectId(platformId);
    const instructor = Types.ObjectId.isValid(id) ? await this.model.findOne({ _id: id, platform, deleted: false }) : null;
    if (!instructor) throw new NotFoundException('المدرّس غير موجود');

    const orphan = await this.courseModel.exists({ platform, deleted: false, instructors: [instructor._id] });
    if (orphan) {
      throw new ConflictException({
        code: 'INSTRUCTOR_ONLY_TEACHER',
        message: 'لا يمكن حذف مدرّس هو المدرّس الوحيد لكورس. يُرجى ربط الكورس بمدرّس آخر أولًا.',
      });
    }

    const hadPublished = Boolean(
      await this.courseModel.exists({ platform, instructors: instructor._id, deleted: false, status: CourseStatus.PUBLISHED }),
    );
    await this.courseModel.updateMany({ platform, instructors: instructor._id }, { $pull: { instructors: instructor._id } });
    await this.model.updateOne({ _id: instructor._id, platform }, { $set: { deleted: true, user: null } });
    return { hadPublished };
  }
}
