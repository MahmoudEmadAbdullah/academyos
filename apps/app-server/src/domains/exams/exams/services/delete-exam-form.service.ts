import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ExamForm, ExamFormDocument } from '../schemas/exam-form.schema';
import { FindExamService } from './find-exam.service';

@Injectable()
export class DeleteExamFormService {
  constructor(
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    private readonly findExamService: FindExamService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    index: number,
  ): Promise<void> {
    const exam = await this.findExamService.draft(platformId, examId);
    const forms = await this.findExamService.forms(exam);

    const target = forms.find((form) => form.index === index);
    if (!target) throw new NotFoundException('النموذج غير موجود');

    await this.formModel.deleteOne({ _id: target._id });
    for (const form of forms.filter((item) => item.index > index)) {
      await this.formModel.updateOne(
        { _id: form._id },
        { $set: { index: form.index - 1 } },
      );
    }
  }
}
