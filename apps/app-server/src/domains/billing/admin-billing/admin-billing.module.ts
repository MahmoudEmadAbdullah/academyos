import { Module } from '@nestjs/common';
import {
  CountSubscribersByPlanService,
  CreatePlanService,
  DeletePromoCodeService,
  FindCurrentSubscriptionsService,
  FindPromoCodesPageService,
  FindSubscriptionsPageService,
  FindWalletBalancesService,
  SavePromoCodeService,
  SetPromoCodeActiveService,
} from './services';

const services = [FindWalletBalancesService, FindSubscriptionsPageService, CountSubscribersByPlanService, CreatePlanService, FindCurrentSubscriptionsService, FindPromoCodesPageService, SavePromoCodeService, SetPromoCodeActiveService, DeletePromoCodeService];

@Module({
  providers: [...services],
  exports: [...services],
})
export class AdminBillingModule {}
