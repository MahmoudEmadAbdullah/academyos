import { createHash, randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PAPER_SCAN_LINK_TTL_MS } from 'src/shared/constants';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  PaperScanLink,
  PaperScanLinkDocument,
} from '../schemas/paper-scan-link.schema';
import { FindPaperExamService } from './find-paper-exam.service';
import { ExamDelivery, ExamStatus } from '@academyos/enums';

const hashOf = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

export interface ResolvedScanLink {
  exam: ExamDocument;
  platformId: string;
  createdBy: string;
  expiresAt: Date;
}

@Injectable()
export class ManagePaperScanLinksService {
  constructor(
    @InjectModel(PaperScanLink.name)
    private readonly linkModel: Model<PaperScanLinkDocument>,
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    private readonly findPaperExamService: FindPaperExamService,
  ) {}

  async create(
    platformId: string,
    examId: string,
    userId: string,
  ): Promise<{ token: string; expiresAt: Date }> {
    const exam = await this.findPaperExamService.execute(platformId, examId, {
      published: true,
    });
    const token = randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + PAPER_SCAN_LINK_TTL_MS);
    await this.linkModel.create({
      platform: exam.platform,
      exam: exam._id,
      tokenHash: hashOf(token),
      createdBy: new Types.ObjectId(userId),
      expiresAt,
    });
    return { token, expiresAt };
  }

  async revoke(platformId: string, examId: string): Promise<number> {
    const exam = await this.findPaperExamService.execute(platformId, examId);
    const result = await this.linkModel.updateMany(
      { exam: exam._id, revokedAt: null, expiresAt: { $gt: new Date() } },
      { $set: { revokedAt: new Date() } },
    );
    return result.modifiedCount;
  }

  async resolve(token: string): Promise<ResolvedScanLink> {
    const dead = () =>
      new NotFoundException('رابط التصوير غير صالح أو انتهت مدّته');
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token ?? '')) throw dead();

    const link = await this.linkModel
      .findOne({
        tokenHash: hashOf(token),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      })
      .lean();
    if (!link) throw dead();

    const exam = await this.examModel.findOne({
      _id: link.exam,
      platform: link.platform,
      deleted: false,
    });
    if (
      !exam ||
      exam.delivery !== ExamDelivery.PAPER ||
      exam.status === ExamStatus.DRAFT
    )
      throw dead();

    return {
      exam,
      platformId: String(link.platform),
      createdBy: String(link.createdBy),
      expiresAt: link.expiresAt,
    };
  }
}
