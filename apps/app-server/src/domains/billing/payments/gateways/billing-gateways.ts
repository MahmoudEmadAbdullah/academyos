import { BillingGateway } from './billing-gateway.types';
import { PAYMOB_BILLING_GATEWAY } from './paymob.gateway';
import { BillingGatewayKey } from '@academyos/enums';

export const BILLING_GATEWAYS: readonly BillingGateway[] = [PAYMOB_BILLING_GATEWAY];

export function findBillingGateway(key: string): BillingGateway | null {
  return BILLING_GATEWAYS.find((gateway) => gateway.key === (key as BillingGatewayKey)) ?? null;
}

export function configuredBillingGateways(): BillingGateway[] {
  return BILLING_GATEWAYS.filter((gateway) => gateway.configured());
}
