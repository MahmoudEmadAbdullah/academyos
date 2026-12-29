import { Module } from '@nestjs/common';
import { AdminScopesModule } from 'src/domains/users/admin-auth/admin-scopes/admin-scopes.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminScopesQuery } from './queries/admin-scopes.query';

const queries = [AdminScopesQuery];

@Module({
  imports: [AdminScopesModule, GatewaySharedModule],
  providers: [...queries],
})
export class AdminScopesGatewayModule {}
