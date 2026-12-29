import { Module } from '@nestjs/common';
import { SiteDomainModule } from '../site.module';
import { FindLegalPagesService, SaveLegalPageService } from './services';

const services = [FindLegalPagesService, SaveLegalPageService];

@Module({
  imports: [SiteDomainModule],
  providers: services,
  exports: services,
})
export class AdminSiteModule {}
