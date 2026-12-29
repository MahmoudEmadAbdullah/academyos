import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AiVisionService } from 'src/infra/ai';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { FindExamService } from '../../exams/services/find-exam.service';
import {
  PaperLooseSheet,
  PaperLooseSheetDocument,
} from '../schemas/paper-loose-sheet.schema';
import { PaperScan, PaperScanDocument } from '../schemas/paper-scan.schema';
import { PaperSheet, PaperSheetDocument } from '../schemas/paper-sheet.schema';
import { FindPaperExamService } from './find-paper-exam.service';
import { FindPaperRosterService } from './find-paper-roster.service';
import { PaperMarkStatus, QuestionType } from '@academyos/enums';

export interface PaperProgress {
  students: number;
  printed: number;
  received: number;
  complete: number;
  missing: string[];
  marksToReview: number;
  essaysToGrade: number;
  unassigned: number;
  ai: {
    configured: boolean;
    suggested: number;
    checked: number;
    agreed: number;
  };
  scans: PaperScanDocument[];
}

@Injectable()
export class FindPaperProgressService {
  constructor(
    @InjectModel(PaperSheet.name)
    private readonly sheetModel: Model<PaperSheetDocument>,
    @InjectModel(PaperScan.name)
    private readonly scanModel: Model<PaperScanDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    @InjectModel(PaperLooseSheet.name)
    private readonly looseModel: Model<PaperLooseSheetDocument>,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly findExamService: FindExamService,
    private readonly findPaperRosterService: FindPaperRosterService,
    private readonly aiVisionService: AiVisionService,
  ) {}

  async execute(platformId: string, examId: string): Promise<PaperProgress> {
    const exam = await this.findPaperExamService.execute(platformId, examId);
    const [roster, forms, sheets, attempts, scans, unassigned] =
      await Promise.all([
        this.findPaperRosterService.execute(exam),
        this.findExamService.forms(exam),
        this.sheetModel
          .find({ exam: exam._id })
          .select('platformAccount page')
          .lean(),
        this.attemptModel
          .find({ exam: exam._id })
          .select(
            'platformAccount form paperPages answers.question answers.score answers.mark answers.needsReview answers.aiScore answers.gradedBy',
          )
          .lean(),
        this.scanModel
          .find({ exam: exam._id })
          .sort({ createdAt: -1 })
          .limit(100),
        this.looseModel.distinct('copy', {
          exam: exam._id,
          assignedTo: null,
          read: { $ne: null },
        }),
      ]);

    const pagesOf = new Map<string, number>();
    for (const sheet of sheets)
      pagesOf.set(
        String(sheet.platformAccount),
        (pagesOf.get(String(sheet.platformAccount)) ?? 0) + 1,
      );

    const essayIds = new Set(
      forms.flatMap((form) =>
        form.questions
          .filter((q) => q.type === QuestionType.ESSAY)
          .map((q) => String(q._id)),
      ),
    );
    const received = new Set(
      attempts.map((attempt) => String(attempt.platformAccount)),
    );

    let complete = 0;
    let marksToReview = 0;
    let essaysToGrade = 0;
    const ai = {
      configured: this.aiVisionService.configured(),
      suggested: 0,
      checked: 0,
      agreed: 0,
    };
    for (const attempt of attempts) {
      if (
        (attempt.paperPages ?? []).length >=
        (pagesOf.get(String(attempt.platformAccount)) ?? 1)
      )
        complete += 1;
      for (const answer of attempt.answers ?? []) {
        if (
          answer.needsReview &&
          (answer.mark === PaperMarkStatus.MULTIPLE ||
            answer.mark === PaperMarkStatus.UNCLEAR)
        )
          marksToReview += 1;
        if (
          essayIds.has(String(answer.question)) &&
          (answer.score === null || answer.needsReview)
        )
          essaysToGrade += 1;
        if (
          !essayIds.has(String(answer.question)) ||
          answer.aiScore === null ||
          answer.aiScore === undefined
        )
          continue;
        ai.suggested += 1;
        if (answer.gradedBy && answer.score !== null) {
          ai.checked += 1;
          if (Math.abs(answer.score - answer.aiScore) <= 0.5) ai.agreed += 1;
        }
      }
    }

    return {
      students: roster.length,
      printed: pagesOf.size,
      received: received.size,
      complete,
      missing: [...pagesOf.keys()].filter((account) => !received.has(account)),
      marksToReview,
      essaysToGrade,
      unassigned: unassigned.length,
      ai,
      scans,
    };
  }
}
