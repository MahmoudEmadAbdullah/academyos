import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CurrenciesModule } from 'src/domains/metadata/currencies/currencies.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { Offer, OfferSchema } from './schemas/offer.schema';
import {
  DeleteOfferService,
  FindCoursePricesService,
  FindPlatformOfferService,
  FindPlatformOffersService,
  FindStoreOffersService,
  FindStorePlansService,
  ResolvePlatformCurrencyService,
  SaveOfferService,
} from './services';

const services = [
  DeleteOfferService,
  FindCoursePricesService,
  FindPlatformOfferService,
  FindPlatformOffersService,
  FindStoreOffersService,
  FindStorePlansService,
  ResolvePlatformCurrencyService,
  SaveOfferService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: Offer.name, schema: OfferSchema }]), CoursesModule, CurrenciesModule],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class OffersModule {}
