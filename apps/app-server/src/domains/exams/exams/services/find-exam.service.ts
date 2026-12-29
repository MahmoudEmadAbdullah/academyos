import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Exam, ExamDocument } from '../schemas/exam.schema';
import { ExamForm, ExamFormDocument } from '../schemas/exam-form.schema';
import { ExamStatus } from '@academyos/enums';

@Injectable()
export class FindExamService {
  constructor(
    @InjectModel(Exam.name) private readonly model: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
  ) {}

  async execute(platformId: string, id: string): Promise<ExamDocument> {
    const exam = Types.ObjectId.isValid(id)
      ? await this.model.findOne({
          _id: new Types.ObjectId(id),
          platform: new Types.ObjectId(platformId),
          deleted: false,
        })
      : null;

    if (!exam || !inScope(currentStaffScope(), exam.course))
      throw new NotFoundException('الامتحان غير موجود');
    return exam;
  }

  async draft(platformId: string, id: string): Promise<ExamDocument> {
    const exam = await this.execute(platformId, id);
    if (exam.status !== ExamStatus.DRAFT) {
      throw new BadRequestException(
        'تم نشر هذا الامتحان، ولا يمكن تعديل نماذجه أو إعداداته بعد النشر',
      );
    }
    return exam;
  }

  forms(exam: ExamDocument): Promise<ExamFormDocument[]> {
    return this.formModel
      .find({ exam: exam._id, platform: exam.platform })
      .sort({ index: 1 })
      .exec();
  }
}
