import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FindLessonService } from 'src/domains/courses/courses/services/find-lesson.service';
import {
  QuestionBank,
  QuestionBankDocument,
} from '../schemas/question-bank.schema';
import { FindQuestionBankFolderService } from './find-question-bank-folder.service';

@Injectable()
export class CreateLessonBanksService {
  constructor(
    @InjectModel(QuestionBank.name)
    private readonly bankModel: Model<QuestionBankDocument>,
    private readonly findQuestionBankFolderService: FindQuestionBankFolderService,
    private readonly findLessonService: FindLessonService,
  ) {}

  async execute(
    platformId: string,
    folderId: string,
    lessonIds: string[],
  ): Promise<number> {
    const folder = await this.findQuestionBankFolderService.execute(
      platformId,
      folderId,
    );
    if (!folder.course)
      throw new BadRequestException('بنوك الدروس لتصنيف مرتبط بكورس');

    const lessons = await Promise.all(
      [...new Set(lessonIds)].map((id) =>
        this.findLessonService.execute(platformId, id),
      ),
    );
    if (
      lessons.some((lesson) => String(lesson.course) !== String(folder.course))
    ) {
      throw new BadRequestException('الدروس المختارة ليست من كورس التصنيف');
    }
    const covered = new Set(
      (
        await this.bankModel
          .find({
            platform: folder.platform,
            folder: folder._id,
            deleted: false,
          })
          .select('lessons')
          .lean()
      ).flatMap((bank) => (bank.lessons ?? []).map(String)),
    );
    const fresh = lessons.filter((lesson) => !covered.has(String(lesson._id)));
    if (!fresh.length) return 0;

    await this.bankModel.insertMany(
      fresh.map((lesson) => ({
        platform: folder.platform,
        folder: folder._id,
        course: folder.course,
        lessons: [lesson._id],
        name:
          String((lesson as { title?: string }).title ?? '').slice(0, 120) ||
          'درس',
      })),
    );
    return fresh.length;
  }
}
