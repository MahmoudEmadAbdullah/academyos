import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Certificate, CertificateDocument } from '../schemas/certificate.schema';

@Injectable()
export class FindStudentCertificatesService {
  constructor(@InjectModel(Certificate.name) private readonly model: Model<CertificateDocument>) {}

  execute(platformId: string, platformAccountId: string): Promise<CertificateDocument[]> {
    return this.model
      .find({
        platform: new Types.ObjectId(platformId),
        platformAccount: new Types.ObjectId(platformAccountId),
      })
      .sort({ issuedAt: -1 })
      .exec();
  }
}
