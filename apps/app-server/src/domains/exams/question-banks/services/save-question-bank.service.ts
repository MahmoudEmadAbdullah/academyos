import { currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { BadRequestException, Injectable } from '@nestjs/common';
import { FindPlatformCourseService } from 'src/domains/courses/courses/services';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  QuestionBank,
  QuestionBankDocument,
} from '../schemas/question-bank.schema';
import { FindLessonService } from 'src/domains/courses/courses/services/find-lesson.service';
import { FindQuestionBankService } from './find-question-bank.service';
import { FindQuestionBankFolderService } from './find-question-bank-folder.service';

@Injectable()
export class SaveQuestionBankService {
  constructor(
    @InjectModel(QuestionBank.name)
    private readonly model: Model<QuestionBankDocument>,
    private readonly findQuestionBankService: FindQuestionBankService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findQuestionBankFolderService: FindQuestionBankFolderService,
    private readonly findLessonService: FindLessonService,
  ) {}

  async execute(
    platformId: string,
    id: string | null,
    data: {
      name?: string;
      description?: string | null;
      practiceEnabled?: boolean;
      practiceCourse?: string | null;
      course?: string | null;
      folder?: string | null;
      lessons?: string[] | null;
    },
  ): Promise<QuestionBankDocument> {
    const bank = id
      ? await this.findQuestionBankService.execute(platformId, id)
      : new this.model({ platform: new Types.ObjectId(platformId) });

    const name = data.name?.trim();
    if (!id && !name) throw new BadRequestException('اسم البنك مطلوب');
    if (data.name !== undefined) {
      if (!name) throw new BadRequestException('اسم البنك مطلوب');
      bank.name = name.slice(0, 120);
    }
    if (data.description !== undefined)
      bank.description = data.description?.trim().slice(0, 500) || null;

    if (data.course !== undefined) {
      bank.course = data.course
        ? (
            await this.findPlatformCourseService.execute(
              platformId,
              data.course,
            )
          )._id
        : null;
    }
    if (data.folder) {
      const folder = await this.findQuestionBankFolderService.execute(
        platformId,
        data.folder,
      );
      if (
        id &&
        bank.folder &&
        String(bank.course ?? '') !== String(folder.course ?? '')
      ) {
        throw new BadRequestException('لا يمكن نقل البنك إلى تصنيف كورس آخر');
      }
      bank.folder = folder._id;
      bank.course = folder.course;
    }
    if (data.lessons !== undefined) {
      const lessons = await Promise.all(
        [...new Set(data.lessons ?? [])]
          .slice(0, 60)
          .map((lesson) => this.findLessonService.execute(platformId, lesson)),
      );
      if (
        lessons.some(
          (lesson) =>
            !bank.course || String(lesson.course) !== String(bank.course),
        )
      ) {
        throw new BadRequestException('دروس البنك يجب أن تكون من كورسه');
      }
      bank.lessons = lessons.map((lesson) => lesson._id);
    }

    if (currentStaffScope() && !bank.course)
      throw new BadRequestException('يُرجى اختيار الكورس');

    if (data.practiceCourse !== undefined) {
      bank.practiceCourse = data.practiceCourse
        ? (
            await this.findPlatformCourseService.execute(
              platformId,
              data.practiceCourse,
            )
          )._id
        : null;
    }
    if (data.practiceEnabled !== undefined)
      bank.practiceEnabled = data.practiceEnabled;
    if (bank.practiceEnabled && !bank.practiceCourse) {
      throw new BadRequestException(
        'يُرجى اختيار الكورس الذي يُتاح التدريب لطلابه',
      );
    }

    return bank.save();
  }
}
