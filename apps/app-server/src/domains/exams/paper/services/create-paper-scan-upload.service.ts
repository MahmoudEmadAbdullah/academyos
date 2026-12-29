import { Injectable } from '@nestjs/common';
import {
  CreateUploadUrlService,
  UploadUrl,
} from 'src/domains/cdn/storage/services';
import { FindPaperExamService } from './find-paper-exam.service';
import { UploadPurpose } from '@academyos/enums';

@Injectable()
export class CreatePaperScanUploadService {
  constructor(
    private readonly findPaperExamService: FindPaperExamService,
    private readonly createUploadUrlService: CreateUploadUrlService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    file: { mimetype: string; sizeInBytes: number },
  ): Promise<UploadUrl> {
    const exam = await this.findPaperExamService.execute(platformId, examId, {
      published: true,
    });

    return this.createUploadUrlService.execute({
      purpose: UploadPurpose.PAPER_SCAN,
      scope: { platform: platformId, owner: String(exam._id) },
      mimetype: file.mimetype,
      sizeInBytes: file.sizeInBytes,
    });
  }
}
