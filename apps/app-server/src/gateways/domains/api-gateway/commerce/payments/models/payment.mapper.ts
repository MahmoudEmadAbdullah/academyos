import { PaymentInstallationDocument } from 'src/domains/commerce/payment-installations/schemas/payment-installation.schema';
import { PaymentProviderDefinition } from 'src/domains/commerce/payment-providers/payment-provider.types';
import { paymentReturnUrl, paymentWebhookUrl } from 'src/shared/utils/webhook-url.util';
import { ApiPaymentInstallation, ApiPaymentProvider } from './payment.model';

export interface GatewayLinks {
  apiOrigin: string;
}

export function toApiInstallation(
  installation: PaymentInstallationDocument,
  provider: PaymentProviderDefinition,
  links: GatewayLinks,
): ApiPaymentInstallation {

  return {
    _id: String(installation._id),
    scid: installation.scid,
    provider: installation.provider,
    label: installation.label ?? null,
    values: [...installation.settings.entries()].map(([key, value]) => ({ key, value })),
    secrets: [...installation.secretHints.entries()].map(([key, hint]) => ({ key, hint })),
    configured: installation.configured,
    enabled: installation.enabled,
    position: installation.position,
    lastTestedAt: installation.lastTestedAt ?? null,
    lastTestOk: installation.lastTestOk ?? null,
    lastTestError: installation.lastTestError ?? null,
    lastWebhookAt: installation.lastWebhookAt ?? null,
    webhookUrl: provider.gateway ? paymentWebhookUrl(links.apiOrigin, String(installation._id)) : null,
    returnUrl: provider.gateway ? paymentReturnUrl(links.apiOrigin, String(installation._id)) : null,
  };
}

export function toApiProvider(
  provider: PaymentProviderDefinition,
  installations: PaymentInstallationDocument[],
  links: GatewayLinks,
): ApiPaymentProvider {
  return {
    key: provider.key,
    kind: provider.kind,
    name: provider.name,
    tagline: provider.tagline,
    description: provider.description,
    markets: provider.markets,
    currencies: provider.currencies ?? null,
    brandColor: provider.brand.color,
    brandMark: provider.brand.mark,
    logo: provider.logo,
    fields: provider.fields.map((field) => ({
      key: field.key,
      label: field.label,
      type: field.type,
      required: field.required,
      placeholder: field.placeholder ?? null,
      help: field.help ?? null,
      options: field.options ?? null,
      ltr: field.ltr ?? false,
      public: field.public ?? false,
    })),
    setupSteps: provider.setupSteps ?? [],
    singleton: provider.singleton,
    installations: installations.map((installation) => toApiInstallation(installation, provider, links)),
  };
}
