import { BILLING_PAYMENT_WEBHOOKS_ROUTE, PLATFORM_PAYMENT_WEBHOOKS_ROUTE } from 'src/shared/constants';
import { REST_API_PREFIX } from '@academyos/constants';

export const paymentWebhookUrl = (origin: string, installationId: string): string =>
  `${origin}/${REST_API_PREFIX}/${PLATFORM_PAYMENT_WEBHOOKS_ROUTE}/${installationId}`;

export const paymentReturnUrl = (origin: string, installationId: string, orderCode?: string): string =>
  `${paymentWebhookUrl(origin, installationId)}/return${orderCode ? `?code=${encodeURIComponent(orderCode)}` : ''}`;

export const billingWebhookUrl = (origin: string, provider: string): string =>
  `${origin.replace(/\/+$/, '')}/${REST_API_PREFIX}/${BILLING_PAYMENT_WEBHOOKS_ROUTE}/${provider}`;

export const billingReturnUrl = (origin: string, provider: string): string => `${billingWebhookUrl(origin, provider)}/return`;
