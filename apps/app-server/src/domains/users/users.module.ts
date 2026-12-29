import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module';
import { AdminUsersModule } from './admin-users/admin-users.module';
import { VerificationModule } from './verification/verification.module';
import { AuthModule } from './auth/auth.module';
import { AdminAuthModule } from './admin-auth/admin-auth.module';

@Module({
  imports: [UsersModule, AdminUsersModule, VerificationModule, AuthModule, AdminAuthModule],
  exports: [UsersModule, AdminUsersModule, VerificationModule, AuthModule, AdminAuthModule],
})
export class UsersDomainModule {}
