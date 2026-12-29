import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import {
  ExamForm,
  ExamFormDocument,
} from '../../exams/schemas/exam-form.schema';
import { ExamDocument } from '../../exams/schemas/exam.schema';
import {
  PaperLooseSheet,
  PaperLooseSheetDocument,
} from '../schemas/paper-loose-sheet.schema';
import { PaperGradingQueueService } from '../grading/services/paper-grading-queue.service';
import { ApplyPaperReadService } from './apply-paper-read.service';
import { FindPaperExamService } from './find-paper-exam.service';
import { PaperStudentCodeIssue, PlatformAccountStatus } from '@academyos/enums';

export interface LooseCopy {
  copy: number;
  formIndex: number;
  read: number;
  pages: number;
  nameCrop: string | null;
  generic: boolean;
  codeCrop: string | null;
  codeRead: string | null;
  codeIssue: PaperStudentCodeIssue | null;
}

export type AttachResult = 'attached' | 'taken' | 'already_read';

@Injectable()
export class ManageLooseSheetsService {
  constructor(
    @InjectModel(PaperLooseSheet.name)
    private readonly looseModel: Model<PaperLooseSheetDocument>,
    @InjectModel(PlatformAccount.name)
    private readonly accountModel: Model<PlatformAccountDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly applyPaperReadService: ApplyPaperReadService,
    private readonly paperGradingQueueService: PaperGradingQueueService,
  ) {}

  async pending(platformId: string, examId: string): Promise<LooseCopy[]> {
    const exam = await this.findPaperExamService.execute(platformId, examId);
    const read = await this.looseModel.distinct('copy', {
      exam: exam._id,
      assignedTo: null,
      read: { $ne: null },
    });
    if (!read.length) return [];

    const rows = await this.looseModel
      .find({ exam: exam._id, copy: { $in: read } })
      .select(
        'copy page form read nameCrop generic codeCrop codeRead codeIssue',
      )
      .sort({ copy: 1, page: 1 })
      .lean();
    const forms = await this.formModel
      .find({ exam: exam._id })
      .select('index')
      .lean();
    const indexOf = new Map(
      forms.map((form) => [String(form._id), form.index]),
    );

    const copies = new Map<number, LooseCopy>();
    for (const row of rows) {
      const copy = copies.get(row.copy) ?? {
        copy: row.copy,
        formIndex: indexOf.get(String(row.form)) ?? 0,
        read: 0,
        pages: 0,
        nameCrop: null,
        generic: Boolean(row.generic),
        codeCrop: null,
        codeRead: null,
        codeIssue: null,
      };
      copy.pages += 1;
      if (row.read) copy.read += 1;
      if (row.nameCrop && (!copy.nameCrop || row.page === 0))
        copy.nameCrop = row.nameCrop;
      if (row.page === 0)
        Object.assign(copy, {
          codeCrop: row.codeCrop ?? null,
          codeRead: row.codeRead ?? null,
          codeIssue: row.codeIssue ?? null,
        });
      copies.set(row.copy, copy);
    }
    return [...copies.values()];
  }

  async assign(
    platformId: string,
    examId: string,
    copy: number,
    accountId: string,
    userId: string,
  ): Promise<void> {
    const exam = await this.findPaperExamService.execute(platformId, examId, {
      published: true,
    });
    const account = Types.ObjectId.isValid(accountId)
      ? await this.accountModel
          .findOne({
            _id: new Types.ObjectId(accountId),
            platform: exam.platform,
            deleted: false,
            status: PlatformAccountStatus.ACTIVE,
          })
          .select('_id')
          .lean()
      : null;
    if (!account) throw new NotFoundException('الطالب غير موجود');

    const result = await this.attach(
      exam,
      copy,
      account._id,
      new Types.ObjectId(userId),
    );
    if (result === 'already_read')
      throw new ConflictException(
        'لهذا الطالب ورقة مقروءة بالفعل في هذا الاختبار',
      );
    if (result === 'taken')
      throw new BadRequestException('هذه الورقة أُسندت لطالب من قبل');
    if (exam.paper?.aiReading)
      await this.paperGradingQueueService.enqueue(exam._id);
  }

  async attach(
    exam: ExamDocument,
    copy: number,
    account: Types.ObjectId,
    by: Types.ObjectId | null,
    except?: number,
  ): Promise<AttachResult> {
    if (
      await this.attemptModel.exists({
        exam: exam._id,
        platformAccount: account,
      })
    )
      return 'already_read';

    const claimed = await this.looseModel.updateMany(
      { exam: exam._id, copy, assignedTo: null },
      {
        $set: {
          assignedTo: account,
          assignedBy: by,
          assignedAt: new Date(),
          codeIssue: null,
        },
      },
    );
    if (!claimed.modifiedCount) return 'taken';

    const pages = await this.looseModel
      .find({
        exam: exam._id,
        copy,
        read: { $ne: null },
        ...(except === undefined ? {} : { page: { $ne: except } }),
      })
      .sort({ page: 1 });
    for (const page of pages) {
      const form = await this.formModel.findOne({
        _id: page.form,
        exam: exam._id,
      });
      if (form && page.read)
        await this.applyPaperReadService.execute(
          exam,
          form,
          account,
          page.page,
          page.read,
        );
    }
    return 'attached';
  }
}
