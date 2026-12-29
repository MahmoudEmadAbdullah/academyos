import { Module } from '@nestjs/common';
import { AdminCrmModule } from './admin-crm/admin-crm.module';
import { CrmModule } from './crm/crm.module';

@Module({
  imports: [CrmModule, AdminCrmModule],
  exports: [CrmModule, AdminCrmModule],
})
export class CrmDomainModule {}
