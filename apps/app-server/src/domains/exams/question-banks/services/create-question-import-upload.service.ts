import { Injectable } from '@nestjs/common';
import {
  CreateUploadUrlService,
  UploadUrl,
} from 'src/domains/cdn/storage/services';
import { FindQuestionBankService } from './find-question-bank.service';
import { UploadPurpose } from '@academyos/enums';

@Injectable()
export class CreateQuestionImportUploadService {
  constructor(
    private readonly findQuestionBankService: FindQuestionBankService,
    private readonly createUploadUrlService: CreateUploadUrlService,
  ) {}

  async execute(
    platformId: string,
    bankId: string,
    file: { mimetype: string; sizeInBytes: number },
  ): Promise<UploadUrl> {
    const bank = await this.findQuestionBankService.execute(platformId, bankId);

    return this.createUploadUrlService.execute({
      purpose: UploadPurpose.QUESTION_IMPORT,
      scope: { platform: platformId, owner: String(bank._id) },
      mimetype: file.mimetype,
      sizeInBytes: file.sizeInBytes,
    });
  }
}
