import { Module } from '@nestjs/common';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { AffiliatesModule } from '../affiliates/affiliates.module';
import {
  FindAffiliateDetailService,
  FindAffiliatesPageService,
  ManageAffiliateService,
  ReviewAffiliateReferralsService,
  SaveAffiliateProgramService,
  SettleAffiliatePayoutsService,
} from './services';

const services = [
  FindAffiliateDetailService,
  FindAffiliatesPageService,
  ManageAffiliateService,
  ReviewAffiliateReferralsService,
  SaveAffiliateProgramService,
  SettleAffiliatePayoutsService,
];

@Module({
  imports: [AffiliatesModule, NotifyModule],
  providers: services,
  exports: services,
})
export class AdminAffiliatesModule {}
