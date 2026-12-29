import { BadRequestException, Injectable } from '@nestjs/common';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';

@Injectable()
export class VerifyUploadedObjectService {
  constructor(private readonly awsS3Service: AwsS3Service) {}

  async execute(input: {
    key: string;
    sizeInBytes: number;
    mimetype: string;
  }): Promise<void> {
    const object = await this.awsS3Service.headObject(input.key);
    if (!object) throw new BadRequestException('الملف لم يصل بعد — أعد الرفع');

    if (object.sizeInBytes !== input.sizeInBytes) {
      throw new BadRequestException('حجم الملف المرفوع مختلف عن المُعلن');
    }
    if (object.contentType && object.contentType !== input.mimetype) {
      throw new BadRequestException('نوع الملف المرفوع مختلف عن المُعلن');
    }
  }
}
