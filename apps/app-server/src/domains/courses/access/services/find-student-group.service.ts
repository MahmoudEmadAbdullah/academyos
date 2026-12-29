import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { StudentGroup, StudentGroupDocument } from '../schemas/student-group.schema';

@Injectable()
export class FindStudentGroupService {
  constructor(@InjectModel(StudentGroup.name) private readonly model: Model<StudentGroupDocument>) {}

  async execute(platformId: string, id: string): Promise<StudentGroupDocument> {
    const query = resolveIdQuery(id);
    if (!query) throw new NotFoundException('المجموعة غير موجودة');

    const group = await this.model.findOne({
      ...query,
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });

    if (!group) throw new NotFoundException('المجموعة غير موجودة');
    return group;
  }
}
