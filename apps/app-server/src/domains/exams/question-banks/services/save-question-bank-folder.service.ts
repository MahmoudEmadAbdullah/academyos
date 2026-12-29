import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindPlatformCourseService } from 'src/domains/courses/courses/services/find-platform-course.service';
import { BANK_FOLDER_LIMITS } from 'src/shared/constants';
import { currentStaffScope } from 'src/shared/utils/staff-scope.util';
import {
  QuestionBankFolder,
  QuestionBankFolderDocument,
} from '../schemas/question-bank-folder.schema';
import { FindQuestionBankFolderService } from './find-question-bank-folder.service';

@Injectable()
export class SaveQuestionBankFolderService {
  constructor(
    @InjectModel(QuestionBankFolder.name)
    private readonly model: Model<QuestionBankFolderDocument>,
    private readonly findQuestionBankFolderService: FindQuestionBankFolderService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
  ) {}

  async execute(
    platformId: string,
    id: string | null,
    data: {
      name?: string;
      description?: string | null;
      course?: string | null;
    },
  ): Promise<QuestionBankFolderDocument> {
    const platform = new Types.ObjectId(platformId);
    let folder: QuestionBankFolderDocument;

    if (id) {
      folder = await this.findQuestionBankFolderService.execute(platformId, id);
    } else {
      if (
        (await this.model.countDocuments({ platform, deleted: false })) >=
        BANK_FOLDER_LIMITS.perPlatform
      ) {
        throw new BadRequestException(
          `الحدّ الأقصى ${BANK_FOLDER_LIMITS.perPlatform} تصنيفًا`,
        );
      }
      const course = data.course
        ? ((await this.findPlatformCourseService.execute(
            platformId,
            data.course,
          )) as { _id: Types.ObjectId; title: string })
        : null;
      if (!course && currentStaffScope())
        throw new BadRequestException('يُرجى اختيار الكورس');
      if (
        course &&
        (await this.model.exists({
          platform,
          course: course._id,
          deleted: false,
        }))
      ) {
        throw new BadRequestException('يوجد تصنيف لهذا الكورس بالفعل');
      }
      folder = new this.model({
        platform,
        course: course?._id ?? null,
        name: data.name?.trim() || course?.title || '',
        order: await this.model.countDocuments({ platform, deleted: false }),
      });
    }

    if (data.name !== undefined) {
      const name = data.name.trim();
      if (!name) throw new BadRequestException('اسم التصنيف مطلوب');
      folder.name = name.slice(0, BANK_FOLDER_LIMITS.nameMax);
    }
    if (!folder.name?.trim())
      throw new BadRequestException('اسم التصنيف مطلوب');
    if (data.description !== undefined)
      folder.description = data.description?.trim().slice(0, 500) || null;

    return folder.save();
  }
}
