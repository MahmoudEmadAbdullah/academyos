import { Module } from '@nestjs/common';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { TraceLeakService } from './services';

@Module({
  imports: [PlatformAccountsModule],
  providers: [TraceLeakService],
  exports: [TraceLeakService],
})
export class ProtectionDomainModule {}
