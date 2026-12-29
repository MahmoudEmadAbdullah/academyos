import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OffersModule } from '../offers/offers.module';
import { Coupon, CouponSchema } from './schemas/coupon.schema';
import {
  DeleteCouponService,
  FindPlatformCouponsService,
  RedeemCouponService,
  ResolveCouponService,
  SaveCouponService,
} from './services';

const services = [
  DeleteCouponService,
  FindPlatformCouponsService,
  RedeemCouponService,
  ResolveCouponService,
  SaveCouponService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: Coupon.name, schema: CouponSchema }]), OffersModule],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class CouponsModule {}
