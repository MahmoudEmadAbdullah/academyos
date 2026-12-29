import { Module } from '@nestjs/common';
import { PaymentInstallationsModule } from 'src/domains/commerce/payment-installations/payment-installations.module';
import { GuardiansDomainModule } from 'src/domains/guardians/guardians.module';
import { AppsMeetingsModule } from '../meetings/meetings.module';
import { FindPlatformAppsService } from './services';

@Module({
  imports: [PaymentInstallationsModule, GuardiansDomainModule, AppsMeetingsModule],
  providers: [FindPlatformAppsService],
  exports: [FindPlatformAppsService],
})
export class AppsCatalogModule {}
