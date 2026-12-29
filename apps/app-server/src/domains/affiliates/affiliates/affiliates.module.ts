import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { SiteDomainModule } from 'src/domains/site/site.module';
import { AffiliateClick, AffiliateClickSchema } from './schemas/affiliate-click.schema';
import { AffiliateCode, AffiliateCodeSchema } from './schemas/affiliate-code.schema';
import { AffiliateCommission, AffiliateCommissionSchema } from './schemas/affiliate-commission.schema';
import { AffiliatePayout, AffiliatePayoutSchema } from './schemas/affiliate-payout.schema';
import { AffiliateProgram, AffiliateProgramSchema } from './schemas/affiliate-program.schema';
import { AffiliateReferral, AffiliateReferralSchema } from './schemas/affiliate-referral.schema';
import { Affiliate, AffiliateSchema } from './schemas/affiliate.schema';
import {
  AffiliateAccessService,
  CreateAffiliateCodeService,
  FindAffiliateAnalyticsService,
  FindAffiliateDashboardService,
  FindAffiliateProgramService,
  FindAffiliateRecordsService,
  JoinAffiliateService,
  RecordAffiliateClickService,
  RecordAffiliateCommissionsService,
  RecordAffiliateReferralService,
  RequestAffiliatePayoutService,
  ReverseAffiliateCommissionService,
  SetAffiliateCodeActiveService,
} from './services';

const services = [
  AffiliateAccessService,
  CreateAffiliateCodeService,
  FindAffiliateAnalyticsService,
  FindAffiliateDashboardService,
  FindAffiliateProgramService,
  FindAffiliateRecordsService,
  JoinAffiliateService,
  RecordAffiliateClickService,
  RecordAffiliateCommissionsService,
  RecordAffiliateReferralService,
  RequestAffiliatePayoutService,
  ReverseAffiliateCommissionService,
  SetAffiliateCodeActiveService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AffiliateProgram.name, schema: AffiliateProgramSchema },
      { name: Affiliate.name, schema: AffiliateSchema },
      { name: AffiliateCode.name, schema: AffiliateCodeSchema },
      { name: AffiliateReferral.name, schema: AffiliateReferralSchema },
      { name: AffiliateCommission.name, schema: AffiliateCommissionSchema },
      { name: AffiliatePayout.name, schema: AffiliatePayoutSchema },
      { name: AffiliateClick.name, schema: AffiliateClickSchema },
    ]),
    NotifyModule,
    SiteDomainModule,
  ],
  providers: services,
  exports: [...services, MongooseModule],
})
export class AffiliatesModule {}
