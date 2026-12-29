import { StudentNoticesModule } from 'src/domains/notifications/notices/student-notices.module';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProgressModule } from '../progress/progress.module';
import { Certificate, CertificateSchema } from './schemas/certificate.schema';
import {
  FindCertificateByCodeService,
  FindCourseCertificateService,
  FindPlatformCertificatesService,
  FindStudentCertificatesService,
  IssueCertificateService,
} from './services';

const services = [
  FindCertificateByCodeService,
  FindCourseCertificateService,
  FindPlatformCertificatesService,
  FindStudentCertificatesService,
  IssueCertificateService,
];

@Module({
  imports: [
    NotifyModule,
    MongooseModule.forFeature([{ name: Certificate.name, schema: CertificateSchema }]),
    ProgressModule,
    StudentNoticesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class CertificatesModule {}
