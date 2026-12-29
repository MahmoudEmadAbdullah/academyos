import { Module } from '@nestjs/common';
import { CertificatesModule } from 'src/domains/courses/certificates/certificates.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CertificateMutations } from './mutations/certificate.mutations';
import { CertificateQueries } from './queries/certificate.queries';
import { PlatformCertificatesQuery } from './queries/platform-certificates.query';

@Module({
  imports: [
    CertificatesModule,
    CoursesModule,
    PlatformsModule,
    GatewaySharedModule,
  ],
  providers: [CertificateMutations, CertificateQueries, PlatformCertificatesQuery],
})
export class ApiCertificatesModule {}
