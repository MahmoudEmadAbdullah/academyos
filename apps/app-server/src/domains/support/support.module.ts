import { Module } from '@nestjs/common';
import { AdminSupportModule } from './admin-support/admin-support.module';
import { SupportModule } from './support/support.module';

@Module({
  imports: [SupportModule, AdminSupportModule],
  exports: [SupportModule, AdminSupportModule],
})
export class SupportDomainModule {}
