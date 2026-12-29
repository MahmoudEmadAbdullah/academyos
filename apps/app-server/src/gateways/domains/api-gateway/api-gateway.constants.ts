import { GatewayClientPolicy } from 'src/gateways/shared/context/gateway-context';
import { ClientType } from '@academyos/enums';

export const API_GATEWAY = {
  path: '/graphql',
  schemaFile: 'schema-api.gql',
  typePrefix: 'Api',
} as const;

export const API_GATEWAY_CLIENTS: GatewayClientPolicy = {
  allowed: [ClientType.USER_APP, ClientType.PLATFORM_WEB],
  fallback: ClientType.USER_APP,
};
