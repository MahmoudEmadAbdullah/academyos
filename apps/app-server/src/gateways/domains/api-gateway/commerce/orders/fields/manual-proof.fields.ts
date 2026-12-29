import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { PAYMENT_PROOF_URL_TTL_SEC } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { ApiManualProof } from '../models/order.model';

@Resolver(() => ApiManualProof)
export class ApiManualProofFields {
  constructor(private readonly awsS3Service: AwsS3Service) {}

  @ResolveField(() => String, { nullable: true, description: 'صورة الإيصال — رابط موقّع عمره دقايق. `null` للإثباتات الأقدم من الصور' })
  receiptUrl(@Parent() proof: ApiManualProof): Promise<string> | null {
    if (!proof.receipt) return null;
    return this.awsS3Service.getPresignedGetUrl({ key: proof.receipt, expiresInSec: PAYMENT_PROOF_URL_TTL_SEC });
  }
}
