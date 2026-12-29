import { Module } from '@nestjs/common';
import { AuthModule } from 'src/domains/users/auth/auth.module';
import { AdminLoginModule } from 'src/domains/users/admin-auth/admin-login/admin-login.module';
import { AdminPermissionsModule } from 'src/domains/users/admin-auth/admin-permissions/admin-permissions.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminTokenTransportService } from './services/token-transport.service';
import { MeQuery } from './queries';
import { LoginMutation, RefreshMutation, LogoutMutation, LogoutAllMutation } from './mutations';

const queries = [MeQuery];
const mutations = [LoginMutation, RefreshMutation, LogoutMutation, LogoutAllMutation];

@Module({
  imports: [AuthModule, AdminLoginModule, AdminPermissionsModule, GatewaySharedModule],
  providers: [AdminTokenTransportService, ...queries, ...mutations],
})
export class AdminAuthGatewayModule {}
