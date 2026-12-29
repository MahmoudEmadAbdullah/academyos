import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { ApiMedia } from '../models/media.model';
import { CdnVisibility } from '@academyos/enums';

const PRIVATE_PREVIEW_TTL_SEC = 60 * 60;

interface MediaParent {
  path?: string;
  fileUrl?: string;
  previewUrl?: string;
}

@Resolver(() => ApiMedia)
export class ApiMediaFields {
  constructor(private readonly awsS3Service: AwsS3Service) {}

  @ResolveField(() => String)
  fileUrl(@Parent() media: MediaParent): Promise<string> | string {
    return this.resolve(media, media.fileUrl);
  }

  @ResolveField(() => String)
  previewUrl(@Parent() media: MediaParent): Promise<string> | string {
    return this.resolve(media, media.previewUrl ?? media.fileUrl);
  }

  private resolve(media: MediaParent, fallback: string | undefined): Promise<string> | string {
    if (!media.path?.startsWith(`${CdnVisibility.PRIVATE}/`)) return fallback ?? '';
    return this.awsS3Service.getPresignedGetUrl({ key: media.path, expiresInSec: PRIVATE_PREVIEW_TTL_SEC });
  }
}
