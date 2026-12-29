import { Module } from '@nestjs/common';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { CertificatesModule } from 'src/domains/courses/certificates/certificates.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { ProgressModule } from 'src/domains/courses/progress/progress.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { ProgressMutations } from './mutations/progress.mutations';
import { PlatformProgressQuery } from './queries/platform-progress.query';
import { StoreProgressQuery } from './queries/store-progress.query';

@Module({
  imports: [
    ProgressModule,
    CoursesModule,
    AccessModule,
    CertificatesModule,
    GatewaySharedModule,
  ],
  providers: [ProgressMutations, StoreProgressQuery, PlatformProgressQuery],
})
export class ApiProgressModule {}
