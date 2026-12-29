import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PAPER_CROP_PX_PER_MM, PAPER_SCAN_PDF_PAGES_MAX, paperCropDirectory } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  ExamForm,
  ExamFormDocument,
} from '../../exams/schemas/exam-form.schema';
import { PaperScanMessage } from '../dto/paper-scan.message';
import {
  PaperLooseSheet,
  PaperLooseSheetDocument,
  PaperPageRead,
} from '../schemas/paper-loose-sheet.schema';
import {
  PaperScan,
  PaperScanDocument,
  PaperScanPage,
} from '../schemas/paper-scan.schema';
import { PaperSheet, PaperSheetDocument } from '../schemas/paper-sheet.schema';
import { Homography } from '../utils/homography.util';
import {
  BUBBLE_ROW_HEIGHT,
  LayoutBubbleRow,
  LayoutPage,
  NAME_BOX,
  Rect,
  STUDENT_CODE_AREA,
  STUDENT_CODE_ROWS,
} from '../utils/paper-layout.util';
import { layoutOfSheet } from '../utils/sheet-layout.util';
import { readStudentCode } from '../utils/student-code.util';
import {
  extractPdfPageImages,
  PdfImageError,
  PdfPageImage,
} from '../utils/pdf-images.util';
import {
  GrayImage,
  matchSheet,
  readBubbleRows,
  warpRect,
} from '../utils/scan-image.util';
import { PaperGradingQueueService } from '../grading/services/paper-grading-queue.service';
import { ApplyPaperReadService } from './apply-paper-read.service';
import { EnsureStudentCodesService } from './ensure-student-codes.service';
import { FindPaperRosterService } from './find-paper-roster.service';
import { ManageLooseSheetsService } from './manage-loose-sheets.service';
import { PaperImageService } from './paper-image.service';
import {
  CdnVisibility,
  ExamDelivery,
  PaperMarkStatus,
  PaperScanProblem,
  PaperScanStatus,
  PaperStudentCodeIssue,
} from '@academyos/enums';

const CROP_MARGIN = 1.5;

@Injectable()
export class ProcessPaperScanService {
  private readonly logger = new Logger(ProcessPaperScanService.name);

  constructor(
    @InjectModel(PaperScan.name)
    private readonly scanModel: Model<PaperScanDocument>,
    @InjectModel(PaperSheet.name)
    private readonly sheetModel: Model<PaperSheetDocument>,
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    @InjectModel(PaperLooseSheet.name)
    private readonly looseModel: Model<PaperLooseSheetDocument>,
    private readonly awsS3Service: AwsS3Service,
    private readonly paperImageService: PaperImageService,
    private readonly applyPaperReadService: ApplyPaperReadService,
    private readonly paperGradingQueueService: PaperGradingQueueService,
    private readonly manageLooseSheetsService: ManageLooseSheetsService,
    private readonly ensureStudentCodesService: EnsureStudentCodesService,
    private readonly findPaperRosterService: FindPaperRosterService,
  ) {}

  async execute(message: PaperScanMessage): Promise<void> {
    if (!Types.ObjectId.isValid(message.scan)) return;

    const scan = await this.scanModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(message.scan),
        status: PaperScanStatus.UPLOADED,
      },
      { $set: { status: PaperScanStatus.PROCESSING } },
      { new: true },
    );
    if (!scan) return;

    try {
      const exam = await this.examModel.findOne({
        _id: scan.exam,
        platform: scan.platform,
        deleted: false,
      });
      if (!exam || exam.delivery !== ExamDelivery.PAPER)
        return this.finish(
          scan,
          PaperScanStatus.REJECTED,
          PaperScanProblem.WRONG_EXAM,
          [],
        );

      const bytes = await this.awsS3Service.getFile({ key: scan.key });
      const pages: PaperScanPage[] = [];
      let roster: Promise<Set<string>> | null = null;
      const rosterOf = () =>
        (roster ??= this.findPaperRosterService
          .execute(exam)
          .then((ids) => new Set(ids)));

      if (scan.mimetype === 'application/pdf') {
        let images: Array<PdfPageImage | null>;
        try {
          images = await extractPdfPageImages(bytes, PAPER_SCAN_PDF_PAGES_MAX);
        } catch (error) {
          if (error instanceof PdfImageError)
            return this.finish(
              scan,
              PaperScanStatus.REJECTED,
              PaperScanProblem.UNREADABLE,
              [],
            );
          throw error;
        }
        for (let index = 0; index < images.length; index++) {
          const image = images[index]
            ? await this.paperImageService.toGray(images[index]!)
            : null;
          pages.push(await this.readPage(scan, exam, image, index, rosterOf));
        }
      } else {
        const image = await this.paperImageService.toGray({
          kind: 'file',
          bytes,
        });
        pages.push(await this.readPage(scan, exam, image, 0, rosterOf));
      }

      const matched = pages.some(
        (page) => page.status === PaperScanStatus.MATCHED,
      );
      const problem = matched
        ? null
        : (pages[0]?.problem ?? PaperScanProblem.UNREADABLE);
      await this.finish(
        scan,
        matched ? PaperScanStatus.MATCHED : PaperScanStatus.REJECTED,
        problem,
        pages,
      );
      if (matched && exam.paper?.aiReading)
        await this.paperGradingQueueService.enqueue(exam._id);
    } catch (error) {
      this.logger.error(
        `paper scan failed · ${String(scan._id)} · ${(error as Error).message}`,
      );
      await this.finish(
        scan,
        PaperScanStatus.REJECTED,
        PaperScanProblem.FAILED,
        scan.pages ?? [],
      );
    }
  }

  private async finish(
    scan: PaperScanDocument,
    status: PaperScanStatus,
    problem: PaperScanProblem | null,
    pages: PaperScanPage[],
  ): Promise<void> {
    await this.scanModel.updateOne(
      { _id: scan._id },
      { $set: { status, problem, pages, processedAt: new Date() } },
    );
  }

  private async readPage(
    scan: PaperScanDocument,
    exam: ExamDocument,
    image: GrayImage | null,
    index: number,
    rosterOf: () => Promise<Set<string>>,
  ): Promise<PaperScanPage> {
    const rejected = (problem: PaperScanProblem): PaperScanPage => ({
      index,
      status: PaperScanStatus.REJECTED,
      problem,
      platformAccount: null,
      attempt: null,
      sheetPage: null,
      review: 0,
      copy: null,
    });
    if (!image) return rejected(PaperScanProblem.UNREADABLE);

    const match = matchSheet(image);
    if (match === 'markers')
      return rejected(PaperScanProblem.MARKERS_NOT_FOUND);
    if (match === 'code') return rejected(PaperScanProblem.CODE_NOT_READ);

    const scope = { code: match.code, exam: exam._id, platform: exam.platform };
    const [sheet, loose] = await Promise.all([
      this.sheetModel.findOne(scope),
      this.looseModel.findOne(scope),
    ]);
    const target = sheet ?? loose;
    if (!target) return rejected(PaperScanProblem.WRONG_EXAM);

    const form = await this.formModel.findOne({
      _id: target.form,
      exam: exam._id,
    });
    const layoutPage = form
      ? layoutOfSheet(form, Boolean(loose?.generic))?.pages[target.page]
      : undefined;
    if (!form || !layoutPage) return rejected(PaperScanProblem.WRONG_EXAM);

    const folder = `${CdnVisibility.PRIVATE}/${paperCropDirectory(String(exam.platform), String(exam._id))}/${String(target._id)}`;
    const read = await this.readImage(
      scan,
      layoutPage,
      image,
      match.homography,
      folder,
    );
    let owner = sheet?.platformAccount ?? loose?.assignedTo ?? null;

    if (loose) {
      const nameCrop = await this.saveCrop(
        image,
        match.homography,
        NAME_BOX,
        `${folder}/name-${String(scan._id)}.png`,
      );
      await this.looseModel.updateOne(
        { _id: loose._id },
        { $set: { read, ...(nameCrop ? { nameCrop } : {}) } },
      );
      if (loose.generic && loose.page === 0 && !owner) {
        owner = await this.claimByStudentCode(
          exam,
          loose,
          image,
          match.homography,
          folder,
          String(scan._id),
          rosterOf,
        );
      }
    }
    if (!owner) {
      return {
        index,
        status: PaperScanStatus.MATCHED,
        problem: null,
        platformAccount: null,
        attempt: null,
        sheetPage: target.page,
        review: 0,
        copy: loose?.copy ?? null,
      };
    }

    const { attempt, review } = await this.applyPaperReadService.execute(
      exam,
      form,
      owner,
      target.page,
      read,
    );
    return {
      index,
      status: PaperScanStatus.MATCHED,
      problem: null,
      platformAccount: owner,
      attempt: attempt._id,
      sheetPage: target.page,
      review,
      copy: loose?.copy ?? null,
    };
  }

  private async claimByStudentCode(
    exam: ExamDocument,
    loose: PaperLooseSheetDocument,
    image: GrayImage,
    homography: Homography,
    folder: string,
    scanId: string,
    rosterOf: () => Promise<Set<string>>,
  ): Promise<Types.ObjectId | null> {
    const read = readStudentCode(
      readBubbleRows(image, homography, STUDENT_CODE_ROWS),
    );
    const codeCrop = await this.saveCrop(
      image,
      homography,
      STUDENT_CODE_AREA,
      `${folder}/code-${scanId}.png`,
    );

    let issue: PaperStudentCodeIssue | null = null;
    let account: string | null = null;
    if (!read.code)
      issue = read.invalid
        ? PaperStudentCodeIssue.INVALID
        : PaperStudentCodeIssue.UNCLEAR;
    else {
      account = await this.ensureStudentCodesService.owner(
        String(exam.platform),
        read.code,
      );
      if (!account || !(await rosterOf()).has(account))
        issue = PaperStudentCodeIssue.NOT_ENROLLED;
    }

    if (!issue && account) {
      const result = await this.manageLooseSheetsService.attach(
        exam,
        loose.copy,
        new Types.ObjectId(account),
        null,
        loose.page,
      );
      if (result === 'attached') {
        await this.looseModel.updateOne(
          { _id: loose._id },
          { $set: { codeRead: read.raw, ...(codeCrop ? { codeCrop } : {}) } },
        );
        return new Types.ObjectId(account);
      }
      if (result === 'taken')
        return (
          (
            await this.looseModel
              .findById(loose._id)
              .select('assignedTo')
              .lean()
          )?.assignedTo ?? null
        );
      issue = PaperStudentCodeIssue.ALREADY_READ;
    }

    await this.looseModel.updateOne(
      { _id: loose._id },
      {
        $set: {
          codeRead: read.raw,
          codeIssue: issue,
          ...(codeCrop ? { codeCrop } : {}),
        },
      },
    );
    return null;
  }

  private async readImage(
    scan: PaperScanDocument,
    page: LayoutPage,
    image: GrayImage,
    homography: Homography,
    folder: string,
  ): Promise<PaperPageRead> {
    const rows = readBubbleRows(image, homography, page.bubbles);
    const layoutOf = new Map(page.bubbles.map((row) => [row.question, row]));
    const crops: Record<string, string> = {};

    for (const row of rows) {
      if (
        row.status === PaperMarkStatus.OK ||
        row.status === PaperMarkStatus.BLANK
      )
        continue;
      const key = await this.saveCrop(
        image,
        homography,
        rowRect(layoutOf.get(row.question)!),
        `${folder}/${row.question}-${String(scan._id)}.png`,
      );
      if (key) crops[row.question] = key;
    }
    for (const box of page.boxes) {
      const key = await this.saveCrop(
        image,
        homography,
        box,
        `${folder}/${box.question}-${String(scan._id)}.png`,
      );
      if (key) crops[box.question] = key;
    }

    return {
      scan: scan._id,
      rows: rows.map(({ question, status, value }) => ({
        question,
        status,
        value,
      })),
      crops,
      boxes: page.boxes.map((box) => box.question),
    };
  }

  private async saveCrop(
    image: GrayImage,
    homography: Homography,
    rect: Rect,
    key: string,
  ): Promise<string | null> {
    const crop = warpRect(
      image,
      homography,
      {
        x: rect.x - CROP_MARGIN,
        y: rect.y - CROP_MARGIN,
        w: rect.w + 2 * CROP_MARGIN,
        h: rect.h + 2 * CROP_MARGIN,
      },
      PAPER_CROP_PX_PER_MM,
    );
    const png = await this.paperImageService.toPng(crop);
    if (!png) return null;
    await this.awsS3Service.uploadFile({
      key,
      file: png,
      contentType: 'image/png',
      cacheControl: 'private, max-age=31536000, immutable',
    });
    return key;
  }
}

function rowRect(row: LayoutBubbleRow): Rect {
  const left = Math.min(...row.choices.map((choice) => choice.cx)) - 4;
  return { x: left, y: row.y, w: row.x - left, h: BUBBLE_ROW_HEIGHT };
}
