import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Instructor, InstructorDocument } from '../schemas/instructor.schema';
import { StoreInstructor, toStoreInstructor } from '../utils/instructor-present.util';
import { INSTRUCTOR_LIMITS } from '@academyos/constants';
import { CourseStatus } from '@academyos/enums';

export interface StoreInstructorStats {
  courses: number;
  rating: { average: number | null; count: number };
}

const VISIBLE = { deleted: false, visible: true };

@Injectable()
export class FindStoreInstructorsService {
  constructor(
    @InjectModel(Instructor.name) private readonly model: Model<InstructorDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async list(platformId: string, limit: number = INSTRUCTOR_LIMITS.perPlatform): Promise<StoreInstructor[]> {
    const rows = await this.model
      .find({ platform: new Types.ObjectId(platformId), ...VISIBLE })
      .sort({ position: 1, createdAt: 1 })
      .limit(Math.min(Math.max(limit, 1), INSTRUCTOR_LIMITS.perPlatform))
      .lean();
    return rows.map(toStoreInstructor);
  }

  async byIds(platformId: string, ids: string[]): Promise<StoreInstructor[]> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return [];
    const rows = await this.model.find({ _id: { $in: valid }, platform: new Types.ObjectId(platformId), ...VISIBLE }).lean();
    const byId = new Map(rows.map((row) => [String(row._id), toStoreInstructor(row)]));
    return ids.map((id) => byId.get(id)).filter((row): row is StoreInstructor => Boolean(row));
  }

  async bySlug(platformId: string, slug: string): Promise<StoreInstructor | null> {
    const row = await this.model
      .findOne({ platform: new Types.ObjectId(platformId), slug: String(slug).toLowerCase().trim(), ...VISIBLE })
      .lean();
    return row ? toStoreInstructor(row) : null;
  }

  async stats(platformId: string, ids: string[]): Promise<Map<string, StoreInstructorStats>> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    if (!valid.length) return new Map();
    const rows = await this.courseModel.aggregate<{ _id: Types.ObjectId; courses: number; reviews: number; weighted: number }>([
      { $match: { platform: new Types.ObjectId(platformId), deleted: false, status: CourseStatus.PUBLISHED, instructors: { $in: valid } } },
      { $unwind: '$instructors' },
      { $match: { instructors: { $in: valid } } },
      {
        $group: {
          _id: '$instructors',
          courses: { $sum: 1 },
          reviews: { $sum: { $ifNull: ['$reviewsCount', 0] } },
          weighted: { $sum: { $multiply: [{ $ifNull: ['$averageRating', 0] }, { $ifNull: ['$reviewsCount', 0] }] } },
        },
      },
    ]);
    return new Map(
      rows.map((row) => [
        String(row._id),
        {
          courses: row.courses,
          rating: { average: row.reviews ? Math.round((row.weighted / row.reviews) * 10) / 10 : null, count: row.reviews },
        },
      ]),
    );
  }

  async forCourses(platformId: string, courses: { _id: unknown; instructors?: unknown[] }[]): Promise<Map<string, StoreInstructor[]>> {
    const ids = [...new Set(courses.flatMap((course) => (course.instructors ?? []).map(String)))];
    const found = await this.byIds(platformId, ids);
    const byId = new Map(found.map((row) => [row.id, row]));
    return new Map(
      courses.map((course) => [
        String(course._id),
        (course.instructors ?? []).map((id) => byId.get(String(id))).filter((row): row is StoreInstructor => Boolean(row)),
      ]),
    );
  }
}
