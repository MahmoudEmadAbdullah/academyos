import { Module } from '@nestjs/common';
import { AuthModule } from 'src/domains/users/auth/auth.module';
import { AdminImpersonationModule } from 'src/domains/users/admin-auth/admin-impersonation/admin-impersonation.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { TokenTransportService } from './services/token-transport.service';
import { AffiliatesModule } from 'src/domains/affiliates/affiliates/affiliates.module';
import { MarketingModule } from 'src/domains/marketing/marketing/marketing.module';
import { CrmModule } from 'src/domains/crm/crm/crm.module';
import {
  CheckIdentifierMutation,
  VerifyOtpMutation,
  ResendOtpMutation,
  RegisterMutation,
  LoginMutation,
  RefreshMutation,
  LogoutMutation,
  LogoutAllMutation,
  AddIdentifierMutation,
  ConfirmIdentifierMutation,
  ForgotPasswordMutation,
  ResetPasswordMutation,
  ChangePasswordMutation,
  RedeemImpersonationMutation,
} from './mutations';

const queries = [];
const mutations = [
  CheckIdentifierMutation,
  VerifyOtpMutation,
  ResendOtpMutation,
  RegisterMutation,
  LoginMutation,
  RefreshMutation,
  LogoutMutation,
  LogoutAllMutation,
  AddIdentifierMutation,
  ConfirmIdentifierMutation,
  ForgotPasswordMutation,
  ResetPasswordMutation,
  ChangePasswordMutation,
  RedeemImpersonationMutation,
];

@Module({
  imports: [AuthModule, AdminImpersonationModule, GatewaySharedModule, AffiliatesModule, MarketingModule, CrmModule],
  providers: [TokenTransportService, ...queries, ...mutations],
  exports: [TokenTransportService],
})
export class ApiAuthModule {}
