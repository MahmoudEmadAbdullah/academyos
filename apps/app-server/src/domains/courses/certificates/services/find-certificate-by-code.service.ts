import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Certificate, CertificateDocument } from '../schemas/certificate.schema';
import { normalizeCertificateCode } from '../utils/certificate-code.util';

@Injectable()
export class FindCertificateByCodeService {
  constructor(@InjectModel(Certificate.name) private readonly model: Model<CertificateDocument>) {}

  async execute(code: string): Promise<CertificateDocument> {
    const normalized = normalizeCertificateCode(code ?? '');
    const found = normalized ? await this.model.findOne({ code: normalized }) : null;

    if (!found) throw new NotFoundException({ code: 'NOT_FOUND', message: 'لا توجد شهادة بهذا الكود' });

    return found;
  }
}
