import { randomInt } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import { ExamFormDocument } from '../../exams/schemas/exam-form.schema';
import { FindExamService } from '../../exams/services/find-exam.service';
import { PaperSheet, PaperSheetDocument } from '../schemas/paper-sheet.schema';
import { SHEET_CODE_MAX } from '../utils/sheet-code.util';
import { FindPaperExamService } from './find-paper-exam.service';
import { FindPaperRosterService } from './find-paper-roster.service';

export interface PreparedSheet {
  platformAccount: string;
  form: ExamFormDocument;
  codes: number[];
}

interface SheetRow {
  form: Types.ObjectId;
  page: number;
  code: number;
}

export interface PreparedSheets {
  exam: ExamDocument;
  forms: ExamFormDocument[];
  sheets: PreparedSheet[];
}

@Injectable()
export class PreparePaperSheetsService {
  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(PaperSheet.name)
    private readonly sheetModel: Model<PaperSheetDocument>,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly findExamService: FindExamService,
    private readonly findPaperRosterService: FindPaperRosterService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    onlyAccounts?: string[] | null,
  ): Promise<PreparedSheets> {
    const exam = await this.findPaperExamService.execute(platformId, examId, {
      published: true,
    });
    const forms = await this.findExamService.forms(exam);
    if (!forms.length || forms.some((form) => !form.paperLayout))
      throw new BadRequestException('لا توجد أوراق إجابة لهذا الامتحان');

    const roster = await this.findPaperRosterService.execute(exam);
    const wanted = onlyAccounts?.length
      ? roster.filter((id) => onlyAccounts.includes(id))
      : roster;

    const existing = await this.sheetModel
      .find({ exam: exam._id })
      .select('platformAccount form page code')
      .sort({ page: 1 })
      .lean();
    const byAccount = new Map<string, SheetRow[]>();
    for (const row of existing) {
      const key = String(row.platformAccount);
      byAccount.set(key, [
        ...(byAccount.get(key) ?? []),
        { form: row.form, page: row.page, code: row.code },
      ]);
    }

    const fresh = wanted.filter((account) => !byAccount.has(account));
    if (fresh.length) {
      for (const [account, rows] of await this.createMany(exam, forms, fresh))
        byAccount.set(account, rows);
    }

    const formOf = new Map(forms.map((form) => [String(form._id), form]));
    const sheets: PreparedSheet[] = [];

    for (const account of wanted) {
      const rows = byAccount.get(account) ?? [];
      const form = rows.length ? formOf.get(String(rows[0].form)) : undefined;
      if (!form) continue;
      sheets.push({
        platformAccount: account,
        form,
        codes: [...rows].sort((a, b) => a.page - b.page).map((row) => row.code),
      });
    }

    return { exam, forms, sheets };
  }

  private async createMany(
    exam: ExamDocument,
    forms: ExamFormDocument[],
    accounts: string[],
  ): Promise<Map<string, SheetRow[]>> {
    const before = await this.examModel.findOneAndUpdate(
      { _id: exam._id },
      { $inc: { assignSeq: accounts.length } },
      { new: false },
    );
    const start = before?.assignSeq ?? 0;
    const docs = accounts.flatMap((account, i) => {
      const form = forms[(start + i) % forms.length];
      return form.paperLayout!.pages.map((_, page) => ({
        platform: exam.platform,
        exam: exam._id,
        form: form._id,
        platformAccount: new Types.ObjectId(account),
        page,
        code: randomInt(1, SHEET_CODE_MAX),
        layoutVersion: form.paperLayout!.version,
      }));
    });
    try {
      await this.sheetModel.insertMany(docs, { ordered: false });
    } catch (error) {
      if (
        (error as { code?: number }).code !== 11000 &&
        !(error as { writeErrors?: unknown[] }).writeErrors
      )
        throw error;
    }

    const written = await this.sheetModel
      .find({
        exam: exam._id,
        platformAccount: { $in: accounts.map((id) => new Types.ObjectId(id)) },
      })
      .select('platformAccount form page code')
      .lean();
    const out = new Map<string, SheetRow[]>();
    for (const row of written) {
      const key = String(row.platformAccount);
      out.set(key, [
        ...(out.get(key) ?? []),
        { form: row.form, page: row.page, code: row.code },
      ]);
    }

    const formById = new Map(forms.map((form) => [String(form._id), form]));
    for (const [i, account] of accounts.entries()) {
      const rows = out.get(account) ?? [];
      const form =
        (rows[0] && formById.get(String(rows[0].form))) ??
        forms[(start + i) % forms.length];
      if (rows.length < form.paperLayout!.pages.length)
        out.set(account, await this.create(exam, form, account));
    }
    return out;
  }

  private async create(
    exam: ExamDocument,
    form: ExamFormDocument,
    account: string,
  ): Promise<SheetRow[]> {
    const layout = form.paperLayout!;
    const rows: SheetRow[] = [];

    for (let page = 0; page < layout.pages.length; page++) {
      for (let attempt = 0; ; attempt++) {
        const code = randomInt(1, SHEET_CODE_MAX);
        try {
          const row = await this.sheetModel.create({
            platform: exam.platform,
            exam: exam._id,
            form: form._id,
            platformAccount: new Types.ObjectId(account),
            page,
            code,
            layoutVersion: layout.version,
          });
          rows.push({ form: row.form, page: row.page, code: row.code });
          break;
        } catch (error) {
          if ((error as { code?: number }).code !== 11000 || attempt >= 4)
            throw error;
          const taken = await this.sheetModel
            .findOne({
              exam: exam._id,
              platformAccount: new Types.ObjectId(account),
              page,
            })
            .lean();
          if (taken) {
            rows.push({ form: taken.form, page: taken.page, code: taken.code });
            break;
          }
        }
      }
    }
    return rows;
  }
}
