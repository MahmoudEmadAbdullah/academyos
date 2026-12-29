import { Module } from '@nestjs/common';
import { SupportModule } from 'src/domains/support/support/support.module';
import { SupportResolver } from './support.resolver';

@Module({
  imports: [SupportModule],
  providers: [SupportResolver],
})
export class ApiSupportDomainModule {}
