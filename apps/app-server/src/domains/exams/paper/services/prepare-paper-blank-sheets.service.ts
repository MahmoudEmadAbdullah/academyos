import { randomInt } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  PAPER_BLANK_SHEETS_MAX,
  PAPER_ESSAY_LINES_DEFAULT,
} from 'src/shared/constants';
import {
  ExamForm,
  ExamFormDocument,
} from '../../exams/schemas/exam-form.schema';
import { ExamDocument } from '../../exams/schemas/exam.schema';
import { FindExamService } from '../../exams/services/find-exam.service';
import {
  PaperLooseSheet,
  PaperLooseSheetDocument,
} from '../schemas/paper-loose-sheet.schema';
import { PaperSheet, PaperSheetDocument } from '../schemas/paper-sheet.schema';
import { layoutOfSheet } from '../utils/sheet-layout.util';
import {
  layoutPaperSheet,
  PaperLayout,
  PaperLayoutError,
} from '../utils/paper-layout.util';
import { SHEET_CODE_MAX } from '../utils/sheet-code.util';
import { FindPaperExamService } from './find-paper-exam.service';

export interface BlankSheet {
  copy: number;
  form: ExamFormDocument;
  codes: number[];
}

@Injectable()
export class PreparePaperBlankSheetsService {
  constructor(
    @InjectModel(PaperLooseSheet.name)
    private readonly looseModel: Model<PaperLooseSheetDocument>,
    @InjectModel(PaperSheet.name)
    private readonly sheetModel: Model<PaperSheetDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly findExamService: FindExamService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    count: number,
    generic = false,
  ): Promise<BlankSheet[]> {
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > PAPER_BLANK_SHEETS_MAX
    ) {
      throw new BadRequestException(
        `عدد الأوراق الاحتياطية من ١ إلى ${PAPER_BLANK_SHEETS_MAX}`,
      );
    }
    const exam = await this.findPaperExamService.execute(platformId, examId, {
      published: true,
    });
    let forms = await this.findExamService.forms(exam);
    if (!forms.length || forms.some((form) => !form.paperLayout))
      throw new BadRequestException('لا توجد أوراق إجابة لهذا الامتحان');
    if (generic) forms = await this.ensureGenericLayouts(exam, forms);

    const last = await this.looseModel
      .findOne({ exam: exam._id })
      .sort({ copy: -1 })
      .select('copy')
      .lean();
    let next = (last?.copy ?? 0) + 1;
    const sheets: BlankSheet[] = [];

    while (sheets.length < count) {
      const batch = Array.from({ length: count - sheets.length }, () => {
        const copy = next++;
        const form = forms[(copy - 1) % forms.length];
        return { copy, form, layout: layoutOfSheet(form, generic)! };
      });
      const codes = await this.freshCodes(
        batch.reduce((sum, item) => sum + item.layout.pages.length, 0),
      );
      let k = 0;
      const planned = batch.map((item) => ({
        ...item,
        codes: item.layout.pages.map(() => codes[k++]),
      }));
      const docs = planned.flatMap((item) =>
        item.codes.map((code, page) => ({
          platform: exam.platform,
          exam: exam._id,
          form: item.form._id,
          copy: item.copy,
          page,
          code,
          layoutVersion: item.layout.version,
          generic,
        })),
      );
      try {
        await this.looseModel.insertMany(docs, { ordered: false });
      } catch (error) {
        if (
          (error as { code?: number }).code !== 11000 &&
          !(error as { writeErrors?: unknown[] }).writeErrors
        )
          throw error;
      }

      const written = await this.looseModel
        .find({ exam: exam._id, code: { $in: codes } })
        .select('copy code')
        .lean();
      const ours = new Set(written.map((row) => row.code));
      for (const item of planned) {
        if (item.codes.every((code) => ours.has(code)))
          sheets.push({ copy: item.copy, form: item.form, codes: item.codes });
        else
          await this.looseModel.deleteMany({
            exam: exam._id,
            code: { $in: item.codes },
          });
      }
      if (sheets.length < count)
        next = Math.max(
          next,
          ((
            await this.looseModel
              .findOne({ exam: exam._id })
              .sort({ copy: -1 })
              .select('copy')
              .lean()
          )?.copy ?? 0) + 1,
        );
    }
    return sheets.sort((a, b) => a.copy - b.copy);
  }

  private async ensureGenericLayouts(
    exam: ExamDocument,
    forms: ExamFormDocument[],
  ): Promise<ExamFormDocument[]> {
    const missing = forms.filter((form) => !form.paperGenericLayout);
    for (const form of missing) {
      let layout: PaperLayout;
      try {
        layout = layoutPaperSheet(
          form.questions,
          exam.paper?.essayLines ?? PAPER_ESSAY_LINES_DEFAULT,
          { studentCode: true },
        );
      } catch (error) {
        if (error instanceof PaperLayoutError)
          throw new BadRequestException(error.message);
        throw error;
      }
      await this.formModel.updateOne(
        { _id: form._id, paperGenericLayout: null },
        { $set: { paperGenericLayout: layout } },
      );
    }
    return missing.length ? this.findExamService.forms(exam) : forms;
  }

  private async freshCodes(count: number): Promise<number[]> {
    const picked = new Set<number>();
    while (picked.size < count) {
      const candidates: number[] = [];
      while (candidates.length < count - picked.size) {
        const code = randomInt(1, SHEET_CODE_MAX);
        if (!picked.has(code) && !candidates.includes(code))
          candidates.push(code);
      }
      const [sheets, loose] = await Promise.all([
        this.sheetModel
          .find({ code: { $in: candidates } })
          .select('code')
          .lean(),
        this.looseModel
          .find({ code: { $in: candidates } })
          .select('code')
          .lean(),
      ]);
      const taken = new Set([...sheets, ...loose].map((row) => row.code));
      for (const code of candidates) if (!taken.has(code)) picked.add(code);
    }
    return [...picked];
  }
}
