import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PaymentInstallation, PaymentInstallationSchema } from './schemas/payment-installation.schema';
import {
  ConfigurePaymentInstallationService,
  FindPaymentCatalogService,
  FindPaymentInstallationService,
  FindStorePaymentMethodsService,
  InstallPaymentProviderService,
  InstallationConfigService,
  ReorderPaymentInstallationsService,
  SetPaymentInstallationEnabledService,
  TestPaymentInstallationService,
  UninstallPaymentInstallationService,
} from './services';

const services = [
  ConfigurePaymentInstallationService,
  FindPaymentCatalogService,
  FindPaymentInstallationService,
  FindStorePaymentMethodsService,
  InstallPaymentProviderService,
  InstallationConfigService,
  ReorderPaymentInstallationsService,
  SetPaymentInstallationEnabledService,
  TestPaymentInstallationService,
  UninstallPaymentInstallationService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: PaymentInstallation.name, schema: PaymentInstallationSchema }])],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PaymentInstallationsModule {}
