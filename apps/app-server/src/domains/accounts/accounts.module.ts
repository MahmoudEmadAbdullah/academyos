import { Module } from '@nestjs/common';
import { AccountsModule } from './accounts/accounts.module';
import { PlatformAccountsModule } from './platform-accounts/platform-accounts.module';
import { AccountAuthModule } from './account-auth/account-auth.module';

@Module({
  imports: [AccountsModule, PlatformAccountsModule, AccountAuthModule],
  exports: [AccountsModule, PlatformAccountsModule, AccountAuthModule],
})
export class AccountsDomainModule {}
