import { Module } from '@nestjs/common';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { MongooseModule } from '@nestjs/mongoose';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { CdnStorageModule } from 'src/domains/cdn/storage/storage.module';
import { StudentNoticesModule } from 'src/domains/notifications/notices/student-notices.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { OffersModule } from '../offers/offers.module';
import { CouponsModule } from '../coupons/coupons.module';
import { PaymentInstallationsModule } from '../payment-installations/payment-installations.module';
import { ManualProof, ManualProofSchema } from './schemas/manual-proof.schema';
import { Order, OrderSchema } from './schemas/order.schema';
import {
  CreateOrderService,
  CreatePaymentProofUploadService,
  FindOrderProofsService,
  FindPlatformOrderService,
  FindStudentOrdersService,
  FulfillOrderService,
  HandleGatewayEventService,
  ListPlatformOrdersService,
  QuoteOrderCouponService,
  RefundOrderService,
  ReviewOrderService,
  SubmitManualProofService,
  SummarizePlatformOrdersService,
  SummarizePlatformsRevenueService,
  SyncGatewayOrderService,
} from './services';

const services = [
  CreateOrderService,
  CreatePaymentProofUploadService,
  FindOrderProofsService,
  FindPlatformOrderService,
  FindStudentOrdersService,
  FulfillOrderService,
  HandleGatewayEventService,
  ListPlatformOrdersService,
  QuoteOrderCouponService,
  RefundOrderService,
  ReviewOrderService,
  SubmitManualProofService,
  SummarizePlatformOrdersService,
  SummarizePlatformsRevenueService,
  SyncGatewayOrderService,
];

@Module({
  imports: [
    NotifyModule,
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: ManualProof.name, schema: ManualProofSchema },
    ]),
    OffersModule,
    CouponsModule,
    PaymentInstallationsModule,
    CoursesModule,
    AccessModule,
    CdnStorageModule,
    StudentNoticesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class OrdersModule {}
