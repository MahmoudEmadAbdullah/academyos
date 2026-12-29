import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Certificate, CertificateDocument } from '../schemas/certificate.schema';

@Injectable()
export class FindCourseCertificateService {
  constructor(@InjectModel(Certificate.name) private readonly model: Model<CertificateDocument>) {}

  execute(platformAccountId: string, courseId: Types.ObjectId | string): Promise<CertificateDocument | null> {
    return this.model
      .findOne({
        platformAccount: new Types.ObjectId(platformAccountId),
        course: new Types.ObjectId(String(courseId)),
      })
      .exec();
  }
}
