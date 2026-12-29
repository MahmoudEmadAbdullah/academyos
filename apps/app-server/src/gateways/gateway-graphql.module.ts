import { DynamicModule, ModuleMetadata } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { sharedGraphqlConfig } from './shared/graphql/shared-config';
import { registerSharedEnums } from './shared/graphql/register-enums';
import { buildGatewayContext } from './shared/context/gateway-context';
import { ApiGatewayModule } from './domains/api-gateway/api-gateway.module';
import { API_GATEWAY, API_GATEWAY_CLIENTS } from './domains/api-gateway/api-gateway.constants';
import { AdminGatewayModule } from './domains/admin-gateway/admin-gateway.module';
import { ADMIN_GATEWAY, ADMIN_GATEWAY_CLIENTS } from './domains/admin-gateway/admin-gateway.constants';

function apiGateway(): DynamicModule {
  return GraphQLModule.forRoot<ApolloDriverConfig>({
    ...sharedGraphqlConfig,
    path: API_GATEWAY.path,
    include: [ApiGatewayModule],
    autoSchemaFile: join(process.cwd(), API_GATEWAY.schemaFile),
    context: buildGatewayContext(API_GATEWAY_CLIENTS),
  });
}

function adminGateway(): DynamicModule {
  return GraphQLModule.forRoot<ApolloDriverConfig>({
    ...sharedGraphqlConfig,
    path: ADMIN_GATEWAY.path,
    include: [AdminGatewayModule],
    autoSchemaFile: join(process.cwd(), ADMIN_GATEWAY.schemaFile),
    context: buildGatewayContext(ADMIN_GATEWAY_CLIENTS),
  });
}

type GatewayImport = Required<ModuleMetadata>['imports'][number];

export function gatewayImports(): GatewayImport[] {
  registerSharedEnums();

  return [
    adminGateway(),
    apiGateway(),
    AdminGatewayModule,
    ApiGatewayModule,
  ];
}
