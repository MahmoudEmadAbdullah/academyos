import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  QuestionBank,
  QuestionBankDocument,
} from '../schemas/question-bank.schema';
import { FindQuestionBankFolderService } from './find-question-bank-folder.service';

@Injectable()
export class DeleteQuestionBankFolderService {
  constructor(
    @InjectModel(QuestionBank.name)
    private readonly bankModel: Model<QuestionBankDocument>,
    private readonly findQuestionBankFolderService: FindQuestionBankFolderService,
  ) {}

  async execute(platformId: string, id: string): Promise<void> {
    const folder = await this.findQuestionBankFolderService.execute(
      platformId,
      id,
    );
    if (
      await this.bankModel.exists({
        platform: folder.platform,
        folder: folder._id,
        deleted: false,
      })
    ) {
      throw new BadRequestException(
        'لا يمكن حذف تصنيف به بنوك — احذف بنوكه أولًا',
      );
    }
    folder.deleted = true;
    await folder.save();
  }
}
