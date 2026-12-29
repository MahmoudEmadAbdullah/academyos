import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Certificate, CertificateDocument } from '../schemas/certificate.schema';

export interface PlatformCertificateRow {
  certificate: CertificateDocument;
  student: { _id: string; phone: string | null; email: string | null };
}

interface StudentRef {
  _id: Types.ObjectId;
  phone?: string | null;
  account?: { email?: string | null } | null;
}

@Injectable()
export class FindPlatformCertificatesService {
  constructor(@InjectModel(Certificate.name) private readonly model: Model<CertificateDocument>) {}

  async execute(
    platformId: string,
    options: { page: number; limit: number },
  ): Promise<{ rows: PlatformCertificateRow[]; total: number }> {
    const filter = { platform: new Types.ObjectId(platformId), ...courseFilter(currentStaffScope()) };

    const [docs, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ issuedAt: -1 })
        .skip((options.page - 1) * options.limit)
        .limit(options.limit)
        .populate({
          path: 'platformAccount',
          select: 'phone account',
          populate: { path: 'account', select: 'email' },
        }),
      this.model.countDocuments(filter),
    ]);

    return {
      total,
      rows: docs.map((certificate) => {
        const student = certificate.platformAccount as unknown as StudentRef | null;
        return {
          certificate,
          student: {
            _id: String(student?._id ?? certificate.platformAccount),
            phone: student?.phone ?? null,
            email: student?.account?.email ?? null,
          },
        };
      }),
    };
  }
}
