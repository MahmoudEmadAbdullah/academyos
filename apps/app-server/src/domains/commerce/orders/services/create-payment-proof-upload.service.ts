import { Injectable } from '@nestjs/common';
import { CreateUploadUrlService, UploadUrl } from 'src/domains/cdn/storage/services';
import { assertAcceptsProof } from '../utils/payment-proof.util';
import { FindPlatformOrderService } from './find-platform-order.service';
import { UploadPurpose } from '@academyos/enums';

export interface CreateProofUploadInput {
  platformId: string;
  platformAccountId: string;
  code: string;
  mimetype: string;
  sizeInBytes: number;
}

@Injectable()
export class CreatePaymentProofUploadService {
  constructor(
    private readonly findPlatformOrderService: FindPlatformOrderService,
    private readonly createUploadUrlService: CreateUploadUrlService,
  ) {}

  async execute(input: CreateProofUploadInput): Promise<UploadUrl> {
    const order = await this.findPlatformOrderService.byCode(input.platformId, input.code, input.platformAccountId);
    assertAcceptsProof(order);

    return this.createUploadUrlService.execute({
      purpose: UploadPurpose.PAYMENT_PROOF,
      scope: { platform: input.platformId, owner: String(order._id) },
      mimetype: input.mimetype,
      sizeInBytes: input.sizeInBytes,
    });
  }
}
