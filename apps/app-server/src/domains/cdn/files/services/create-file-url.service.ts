import { Injectable } from '@nestjs/common';
import { FILE_URL_TTL_SEC } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';

const INLINE_MIMES = ['application/pdf', 'text/plain'];

@Injectable()
export class CreateFileUrlService {
  constructor(private readonly awsS3Service: AwsS3Service) {}

  execute(input: { key: string; filename: string; mimetype: string }): Promise<string> {
    const disposition = INLINE_MIMES.includes(input.mimetype) ? 'inline' : 'attachment';

    return this.awsS3Service.getPresignedGetUrl({
      key: input.key,
      expiresInSec: FILE_URL_TTL_SEC,
      contentType: input.mimetype,
      contentDisposition: `${disposition}; ${encodeFilename(input.filename)}`,
    });
  }
}

function encodeFilename(name: string): string {
  const clean = name.replace(/[\r\n"\\/]/g, '').trim() || 'file';
  const ascii = clean.replace(/[^\x20-\x7e]/g, '_');
  return `filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(clean).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;
}
