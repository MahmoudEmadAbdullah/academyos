import { CertificateDocument } from 'src/domains/courses/certificates/schemas/certificate.schema';
import { formatCertificateCode } from 'src/domains/courses/certificates/utils/certificate-code.util';
import { ApiCertificate } from './certificate.model';

export const toApiCertificate = (row: CertificateDocument, platformName: string): ApiCertificate => ({
  code: formatCertificateCode(row.code),
  rawCode: row.code,
  studentNameAr: row.studentNameAr,
  studentNameEn: row.studentNameEn,
  courseTitle: row.courseTitle,
  platformName,
  issuedAt: row.issuedAt,
});
