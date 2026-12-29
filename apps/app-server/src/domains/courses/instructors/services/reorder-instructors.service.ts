import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Instructor, InstructorDocument } from '../schemas/instructor.schema';
import { uniqueIds } from '../utils/instructor.util';
import { INSTRUCTOR_LIMITS } from '@academyos/constants';

@Injectable()
export class ReorderInstructorsService {
  constructor(@InjectModel(Instructor.name) private readonly model: Model<InstructorDocument>) {}

  async execute(platformId: string, ids: string[]): Promise<void> {
    const ordered = uniqueIds(ids).filter((id) => Types.ObjectId.isValid(id));
    if (ordered.length > INSTRUCTOR_LIMITS.perPlatform) throw new BadRequestException('عدد المدرّسين أكبر من المسموح');
    const platform = new Types.ObjectId(platformId);
    if (!ordered.length) return;
    await this.model.bulkWrite(
      ordered.map((id, position) => ({
        updateOne: { filter: { _id: new Types.ObjectId(id), platform, deleted: false }, update: { $set: { position } } },
      })),
    );
  }
}
