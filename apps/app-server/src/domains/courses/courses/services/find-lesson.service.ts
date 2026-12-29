import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';

@Injectable()
export class FindLessonService {
  constructor(@InjectModel(Lesson.name) private readonly model: Model<LessonDocument>) {}

  async execute(platformId: string, id: string): Promise<LessonDocument> {
    const query = resolveIdQuery(id);
    if (!query) throw new NotFoundException('الدرس غير موجود');

    const lesson = await this.model.findOne({
      ...query,
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });

    if (!lesson || !inScope(currentStaffScope(), lesson.course)) throw new NotFoundException('الدرس غير موجود');
    return lesson;
  }
}
