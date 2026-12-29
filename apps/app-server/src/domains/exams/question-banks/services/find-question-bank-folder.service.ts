import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import {
  QuestionBankFolder,
  QuestionBankFolderDocument,
} from '../schemas/question-bank-folder.schema';

@Injectable()
export class FindQuestionBankFolderService {
  constructor(
    @InjectModel(QuestionBankFolder.name)
    private readonly model: Model<QuestionBankFolderDocument>,
  ) {}

  async execute(
    platformId: string,
    id: string,
  ): Promise<QuestionBankFolderDocument> {
    const folder = Types.ObjectId.isValid(id)
      ? await this.model.findOne({
          _id: new Types.ObjectId(id),
          platform: new Types.ObjectId(platformId),
          deleted: false,
        })
      : null;
    if (!folder || !inScope(currentStaffScope(), folder.course))
      throw new NotFoundException('التصنيف غير موجود');
    return folder;
  }
}
