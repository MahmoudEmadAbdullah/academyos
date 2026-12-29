import { GatewayClientPolicy } from 'src/gateways/shared/context/gateway-context';
import { ClientType } from '@academyos/enums';

export const ADMIN_GATEWAY = {
  path: '/admin/graphql',
  schemaFile: 'schema-admin.gql',
  typePrefix: 'Admin',
} as const;

export const ADMIN_GATEWAY_CLIENTS: GatewayClientPolicy = {
  allowed: [ClientType.ADMIN_WEB],
  fallback: ClientType.ADMIN_WEB,
};
