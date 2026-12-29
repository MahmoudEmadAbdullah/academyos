import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../schemas/course.schema';

@Injectable()
export class ReorderCoursesService {
  constructor(@InjectModel(Course.name) private readonly model: Model<CourseDocument>) {}

  async execute(platformId: string, orderedIds: string[]): Promise<void> {
    const courses = await this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .select('position')
      .lean();

    const current = new Map(courses.map((course) => [String(course._id), course.position]));

    if (
      orderedIds.length !== current.size ||
      new Set(orderedIds).size !== orderedIds.length ||
      orderedIds.some((id) => !current.has(id))
    ) {
      throw new BadRequestException('يجب أن تتضمّن قائمة الترتيب جميع كورسات المنصّة مرّة واحدة');
    }

    const ops = orderedIds
      .map((id, position) => ({ id, position }))
      .filter(({ id, position }) => current.get(id) !== position)
      .map(({ id, position }) => ({
        updateOne: { filter: { _id: new Types.ObjectId(id) }, update: { $set: { position } } },
      }));

    if (ops.length) await this.model.bulkWrite(ops);
  }
}
