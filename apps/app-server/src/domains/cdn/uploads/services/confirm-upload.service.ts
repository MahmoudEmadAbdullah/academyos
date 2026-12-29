import { BadRequestException, Injectable } from '@nestjs/common';
import { MAX_FILE_SIZE_BYTES, mediaKindFromMime } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import {
  UPLOAD_POLICIES,
  type UploadScope,
} from '../../storage/policies/upload-policies';
import {
  AfterUploadResult,
  LogicAfterUploadService,
} from './logic-after-upload.service';
import { UploadPurpose } from '@academyos/enums';

export interface ConfirmUploadInput {
  purpose: UploadPurpose;
  scope: UploadScope;
  key: string;
}

@Injectable()
export class ConfirmUploadService {
  constructor(
    private readonly awsS3Service: AwsS3Service,
    private readonly logicAfterUploadService: LogicAfterUploadService,
  ) {}

  async execute(input: ConfirmUploadInput): Promise<AfterUploadResult> {
    const policy = UPLOAD_POLICIES[input.purpose];
    const key = input.key.trim();

    const [visibility, ...rest] = key.split('/');
    const fileName = rest.pop() ?? '';
    const folder = rest.join('/');
    if (
      !/^[a-z0-9]+\.[a-z0-9]+$/.test(fileName) ||
      folder !== policy.directory(input.scope)
    ) {
      throw new BadRequestException('هذا الملف لا يخصّ عملية الرفع الخاصة بك');
    }

    const object = await this.awsS3Service.headObject(key);
    if (!object) throw new BadRequestException('الملف لم يصل بعد — أعد الرفع');

    const kind = object.contentType
      ? mediaKindFromMime(object.contentType)
      : null;
    const allowed =
      !!kind &&
      policy.kinds.includes(kind) &&
      visibility === policy.visibility(kind) &&
      (!policy.mimes || policy.mimes.includes(object.contentType as string));
    if (!allowed || !kind)
      throw new BadRequestException('نوع الملف المرفوع غير مسموح هنا');

    if (
      object.sizeInBytes >
      (policy.maxBytes?.[kind] ?? MAX_FILE_SIZE_BYTES[kind])
    ) {
      throw new BadRequestException('حجم الملف المرفوع يتجاوز الحد المسموح');
    }

    return this.logicAfterUploadService.execute({
      purpose: input.purpose,
      scope: input.scope,
      key,
      fileName,
    });
  }
}
