import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Otp, OtpSchema } from './schemas/otp.schema';
import {
  SendPhoneOtpService,
  SendEmailOtpService,
  VerifyOtpCodeService,
  ConsumeVerifiedOtpService,
  OtpTokenService,
} from './services';

const services = [
  SendPhoneOtpService,
  SendEmailOtpService,
  VerifyOtpCodeService,
  ConsumeVerifiedOtpService,
  OtpTokenService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: Otp.name, schema: OtpSchema }])],
  providers: [...services],
  exports: [...services],
})
export class VerificationModule {}
