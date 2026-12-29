import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { UsersModule } from '../../users/users.module';
import { AdminScopesModule } from '../admin-scopes/admin-scopes.module';
import { AdminLoginService } from './services';

@Module({
  imports: [AuthModule, UsersModule, AdminScopesModule],
  providers: [AdminLoginService],
  exports: [AdminLoginService],
})
export class AdminLoginModule {}
