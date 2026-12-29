import { Injectable } from '@nestjs/common';
import { paperCropDirectory } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { CdnVisibility } from '@academyos/enums';

const CROP_URL_TTL_SEC = 15 * 60;

@Injectable()
export class SignPaperCropsService {
  constructor(private readonly awsS3Service: AwsS3Service) {}

  async execute(
    platformId: string,
    examId: string,
    keys: Array<string | null | undefined>,
  ): Promise<Map<string, string>> {
    const prefix = `${CdnVisibility.PRIVATE}/${paperCropDirectory(platformId, examId)}/`;
    const wanted = [
      ...new Set(
        keys.filter((key): key is string => Boolean(key?.startsWith(prefix))),
      ),
    ];

    const urls = await Promise.all(
      wanted.map(
        async (key) =>
          [
            key,
            await this.awsS3Service.getPresignedGetUrl({
              key,
              expiresInSec: CROP_URL_TTL_SEC,
              contentType: 'image/png',
            }),
          ] as const,
      ),
    );
    return new Map(urls);
  }
}
