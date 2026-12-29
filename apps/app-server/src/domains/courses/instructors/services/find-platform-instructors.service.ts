import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Instructor, InstructorDocument } from '../schemas/instructor.schema';
import { CourseStatus } from '@academyos/enums';

export interface PlatformInstructorRow {
  instructor: InstructorDocument;
  courses: number;
  published: number;
}

@Injectable()
export class FindPlatformInstructorsService {
  constructor(
    @InjectModel(Instructor.name) private readonly model: Model<InstructorDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(platformId: string): Promise<PlatformInstructorRow[]> {
    const platform = new Types.ObjectId(platformId);
    const [rows, counts] = await Promise.all([
      this.model.find({ platform, deleted: false }).sort({ position: 1, createdAt: 1 }).exec(),
      this.courseModel.aggregate<{ _id: Types.ObjectId; courses: number; published: number }>([
        { $match: { platform, deleted: false, 'instructors.0': { $exists: true } } },
        { $unwind: '$instructors' },
        {
          $group: {
            _id: '$instructors',
            courses: { $sum: 1 },
            published: { $sum: { $cond: [{ $eq: ['$status', CourseStatus.PUBLISHED] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const byId = new Map(counts.map((row) => [String(row._id), row]));
    return rows.map((instructor) => ({
      instructor,
      courses: byId.get(String(instructor._id))?.courses ?? 0,
      published: byId.get(String(instructor._id))?.published ?? 0,
    }));
  }

  async forCourses(platformId: string, courseIds: string[]): Promise<Map<string, { name: string; photo: string | null }[]>> {
    const platform = new Types.ObjectId(platformId);
    const ids = courseIds.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    if (!ids.length) return new Map();
    const courses = await this.courseModel.find({ _id: { $in: ids }, platform }).select('instructors').lean();
    const people = await this.model
      .find({ _id: { $in: courses.flatMap((row) => row.instructors ?? []) }, platform, deleted: false })
      .select('name photo')
      .lean();
    const byId = new Map(people.map((row) => [String(row._id), { name: row.name, photo: row.photo ?? null }]));
    return new Map(
      courses.map((row) => [
        String(row._id),
        (row.instructors ?? []).map((id) => byId.get(String(id))).filter((value): value is { name: string; photo: string | null } => Boolean(value)),
      ]),
    );
  }

  async one(platformId: string, id: string): Promise<InstructorDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.model.findOne({ _id: id, platform: new Types.ObjectId(platformId), deleted: false }).exec();
  }
}
