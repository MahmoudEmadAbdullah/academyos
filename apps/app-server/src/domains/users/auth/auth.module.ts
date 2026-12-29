import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { VerificationModule } from '../verification/verification.module';
import { SessionsModule } from './sessions/sessions.module';
import { CountriesModule } from 'src/domains/metadata/countries/countries.module';
import { AuthService } from './auth.service';
import {
  CheckPhoneService,
  ResendPhoneOtpService,
  RegisterWithPhoneService,
  LoginWithPhoneService,
  AddPhoneService,
  ForgotPasswordWithPhoneService,
  CheckEmailService,
  ResendEmailOtpService,
  RegisterWithEmailService,
  LoginWithEmailService,
  AddEmailService,
  ForgotPasswordWithEmailService,
  IssueUserSessionService,
  CheckIdentifierService,
  VerifyOtpService,
  ResendOtpService,
  RegisterService,
  LoginService,
  RefreshSessionService,
  LogoutService,
  AddIdentifierService,
  ConfirmIdentifierService,
  ForgotPasswordService,
  ResetPasswordService,
  ChangePasswordService,
} from './services';

const phoneServices = [
  CheckPhoneService,
  ResendPhoneOtpService,
  RegisterWithPhoneService,
  LoginWithPhoneService,
  AddPhoneService,
  ForgotPasswordWithPhoneService,
];

const emailServices = [
  CheckEmailService,
  ResendEmailOtpService,
  RegisterWithEmailService,
  LoginWithEmailService,
  AddEmailService,
  ForgotPasswordWithEmailService,
];

const flowServices = [
  IssueUserSessionService,
  CheckIdentifierService,
  VerifyOtpService,
  ResendOtpService,
  RegisterService,
  LoginService,
  RefreshSessionService,
  LogoutService,
  AddIdentifierService,
  ConfirmIdentifierService,
  ForgotPasswordService,
  ResetPasswordService,
  ChangePasswordService,
];

@Module({
  imports: [UsersModule, VerificationModule, SessionsModule, CountriesModule],
  providers: [AuthService, ...phoneServices, ...emailServices, ...flowServices],
  exports: [
    AuthService,
    SessionsModule,
    LoginWithPhoneService,
    LoginWithEmailService,
    IssueUserSessionService,
  ],
})
export class AuthModule {}
