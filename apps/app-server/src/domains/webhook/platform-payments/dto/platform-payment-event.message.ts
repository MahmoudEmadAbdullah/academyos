import { GatewayEvent } from 'src/domains/commerce/payment-providers/payment-provider.types';

export interface PlatformPaymentEventMessage {
  installation: string;
  event: GatewayEvent;
}
