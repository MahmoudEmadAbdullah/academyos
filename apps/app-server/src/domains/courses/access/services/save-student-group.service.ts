import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StudentGroup, StudentGroupDocument } from '../schemas/student-group.schema';
import { FindStudentGroupService } from './find-student-group.service';

const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

@Injectable()
export class SaveStudentGroupService {
  constructor(
    @InjectModel(StudentGroup.name) private readonly model: Model<StudentGroupDocument>,
    private readonly findStudentGroupService: FindStudentGroupService,
  ) {}

  async execute(
    platformId: string,
    id: string | null,
    data: { name?: string; color?: string | null },
  ): Promise<StudentGroupDocument> {
    const name = data.name?.trim();
    if (data.color && !COLOR_PATTERN.test(data.color)) throw new BadRequestException('يجب أن يكون اللون بالصيغة #RRGGBB');

    const group = id
      ? await this.findStudentGroupService.execute(platformId, id)
      : new this.model({ platform: new Types.ObjectId(platformId) });

    if (!id && !name) throw new BadRequestException('اسم المجموعة مطلوب');
    if (name !== undefined) {
      if (!name) throw new BadRequestException('اسم المجموعة مطلوب');
      group.name = name;
    }
    if (data.color !== undefined) group.color = data.color;

    try {
      return await group.save();
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('توجد مجموعة بهذا الاسم');
      }
      throw error;
    }
  }
}
