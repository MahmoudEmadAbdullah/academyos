import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PAPER_SCAN_RETENTION_DAYS } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { PaperScan, PaperScanDocument } from '../schemas/paper-scan.schema';
import { PaperGradingQueueService } from '../grading/services/paper-grading-queue.service';
import { RegisterPaperScansService } from './register-paper-scans.service';
import { PaperScanStatus } from '@academyos/enums';

const STUCK_AFTER_MS = 15 * 60_000;

@Injectable()
export class MaintainPaperScansService {
  private readonly logger = new Logger(MaintainPaperScansService.name);

  constructor(
    @InjectModel(PaperScan.name)
    private readonly scanModel: Model<PaperScanDocument>,
    private readonly awsS3Service: AwsS3Service,
    private readonly registerPaperScansService: RegisterPaperScansService,
    private readonly paperGradingQueueService: PaperGradingQueueService,
  ) {}

  async execute(
    now = new Date(),
  ): Promise<{ requeued: number; purged: number; reading: number }> {
    const reading = await this.paperGradingQueueService.sweep();

    const stuck = await this.scanModel
      .find({
        status: PaperScanStatus.PROCESSING,
        updatedAt: { $lt: new Date(now.getTime() - STUCK_AFTER_MS) },
      })
      .select('_id')
      .limit(50)
      .lean();
    let requeued = 0;
    for (const row of stuck) {
      const reset = await this.scanModel.updateOne(
        { _id: row._id, status: PaperScanStatus.PROCESSING },
        { $set: { status: PaperScanStatus.UPLOADED } },
      );
      if (!reset.modifiedCount) continue;
      await this.registerPaperScansService.enqueue(String(row._id));
      requeued += 1;
    }

    const expired = await this.scanModel
      .find({
        purgedAt: null,
        createdAt: {
          $lt: new Date(now.getTime() - PAPER_SCAN_RETENTION_DAYS * 86_400_000),
        },
      })
      .select('key')
      .limit(200)
      .lean();
    let purged = 0;
    for (const row of expired) {
      try {
        await this.awsS3Service.deleteFile({ key: row.key });
        await this.scanModel.updateOne(
          { _id: row._id },
          { $set: { purgedAt: now } },
        );
        purged += 1;
      } catch (error) {
        this.logger.warn(
          `paper scan not purged · ${row.key} · ${(error as Error).message}`,
        );
      }
    }

    return { requeued, purged, reading };
  }
}
