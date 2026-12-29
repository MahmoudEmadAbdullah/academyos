import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PAPER_SCAN_REGISTER_MAX, paperScanDirectory } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { PaperScanMessage } from '../dto/paper-scan.message';
import { PaperScan, PaperScanDocument } from '../schemas/paper-scan.schema';
import { FindPaperExamService } from './find-paper-exam.service';
import { ProcessPaperScanService } from './process-paper-scan.service';
import { PAPER_SCAN_MIMES } from '@academyos/constants';
import { CdnVisibility, PaperScanProblem, PaperScanStatus } from '@academyos/enums';

const paperScanPrefix = (platformId: string, examId: string): string =>
  `${CdnVisibility.PRIVATE}/${paperScanDirectory(platformId, examId)}/`;

@Injectable()
export class RegisterPaperScansService {
  private readonly logger = new Logger(RegisterPaperScansService.name);

  constructor(
    @InjectModel(PaperScan.name)
    private readonly scanModel: Model<PaperScanDocument>,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly awsS3Service: AwsS3Service,
    private readonly rabbitMqService: RabbitMqService,
    private readonly processPaperScanService: ProcessPaperScanService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    keys: string[],
    userId: string | null,
  ): Promise<PaperScanDocument[]> {
    const exam = await this.findPaperExamService.execute(platformId, examId, {
      published: true,
    });
    const unique = [...new Set(keys.map((key) => key?.trim()).filter(Boolean))];
    if (!unique.length)
      throw new BadRequestException('يُرجى رفع ملف واحد على الأقل');
    if (unique.length > PAPER_SCAN_REGISTER_MAX)
      throw new BadRequestException(
        `الحدّ الأقصى ${PAPER_SCAN_REGISTER_MAX} ملفًا في المرّة`,
      );

    const prefix = paperScanPrefix(platformId, String(exam._id));
    const scans: PaperScanDocument[] = [];

    for (const key of unique) {
      if (
        !/^[a-z0-9]+\.(jpg|jpeg|png|webp|pdf)$/.test(
          key.startsWith(prefix) ? key.slice(prefix.length) : '',
        )
      ) {
        throw new BadRequestException('ملف غير صالح لهذا الامتحان');
      }

      const known = await this.scanModel.findOne({ key, exam: exam._id });
      if (known) {
        scans.push(known);
        continue;
      }

      const object = await this.awsS3Service.headObject(key);
      const mimetype = object?.contentType ?? '';
      if (
        !object ||
        object.sizeInBytes < 1 ||
        !(PAPER_SCAN_MIMES as readonly string[]).includes(mimetype)
      ) {
        throw new BadRequestException(
          'لم يكتمل رفع أحد الملفات، يُرجى رفعه مرة أخرى',
        );
      }

      try {
        scans.push(
          await this.scanModel.create({
            platform: exam.platform,
            exam: exam._id,
            key,
            mimetype,
            sizeInBytes: object.sizeInBytes,
            uploadedBy: userId ? new Types.ObjectId(userId) : null,
          }),
        );
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
        const taken = await this.scanModel.findOne({ key, exam: exam._id });
        if (taken) scans.push(taken);
      }
    }

    for (const scan of scans) await this.enqueue(String(scan._id));
    return scans;
  }

  async retry(
    platformId: string,
    examId: string,
    scanId: string,
  ): Promise<PaperScanDocument> {
    const exam = await this.findPaperExamService.execute(platformId, examId, {
      published: true,
    });
    const stuckBefore = new Date(Date.now() - 15 * 60_000);
    const scan = Types.ObjectId.isValid(scanId)
      ? await this.scanModel.findOneAndUpdate(
          {
            _id: new Types.ObjectId(scanId),
            exam: exam._id,
            $or: [
              {
                status: PaperScanStatus.REJECTED,
                problem: PaperScanProblem.FAILED,
              },
              {
                status: PaperScanStatus.PROCESSING,
                updatedAt: { $lt: stuckBefore },
              },
            ],
          },
          {
            $set: {
              status: PaperScanStatus.UPLOADED,
              problem: null,
              pages: [],
            },
          },
          { new: true },
        )
      : null;
    if (!scan)
      throw new BadRequestException(
        'لا يمكن إعادة قراءة هذا الملف، يُرجى تصويره مرة أخرى',
      );

    await this.enqueue(String(scan._id));
    return scan;
  }

  async enqueue(scanId: string): Promise<void> {
    const message: PaperScanMessage = { scan: scanId };
    const queued = await this.rabbitMqService.pushToQueue(
      QUEUES.EXAM_PAPER_SCAN,
      message,
      { useDLQ: true },
    );
    if (queued) return;

    this.logger.warn(`paper scan queue down · reading inline · ${scanId}`);
    void this.processPaperScanService
      .execute(message)
      .catch((error: Error) =>
        this.logger.error(
          `paper scan inline failed · ${scanId} · ${error.message}`,
        ),
      );
  }
}
