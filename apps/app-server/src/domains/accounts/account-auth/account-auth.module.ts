import { Module } from '@nestjs/common';
import { VerificationModule } from 'src/domains/users/verification/verification.module';
import { SessionsModule } from 'src/domains/users/auth/sessions/sessions.module';
import { AccountsModule } from '../accounts/accounts.module';
import { PlatformAccountsModule } from '../platform-accounts/platform-accounts.module';
import {
  BuildPlatformBrandService,
  StartAccountAuthService,
  CompleteAccountAuthService,
  CompleteGuardianAuthService,
  RefreshAccountSessionService,
} from './services';

const services = [
  BuildPlatformBrandService,
  StartAccountAuthService,
  CompleteAccountAuthService,
  CompleteGuardianAuthService,
  RefreshAccountSessionService,
];

@Module({
  imports: [VerificationModule, SessionsModule, AccountsModule, PlatformAccountsModule],
  providers: [...services],
  exports: [...services],
})
export class AccountAuthModule {}
