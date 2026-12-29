import { Injectable } from '@nestjs/common';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { FindPaymentInstallationService } from 'src/domains/commerce/payment-installations/services';
import { getProvider } from 'src/domains/commerce/payment-providers/payment-providers.registry';
import { ORDER_PAGE_PATH } from '@academyos/constants';

@Injectable()
export class ResolvePaymentReturnService {
  constructor(
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
  ) {}

  async execute(installationId: string, query: Record<string, unknown>): Promise<string | null> {
    const installation = await this.findPaymentInstallationService.forWebhook(installationId);
    const gateway = installation ? getProvider(installation.provider).gateway : undefined;
    if (!installation || !gateway) return null;

    const platform = await this.findPlatformByIdService.execute(String(installation.platform));
    const base = (platform as unknown as { url: string }).url;
    const code = (typeof query.code === 'string' && query.code) || gateway.returnOrderCode(query);

    const cancelled = query.cancelled === '1' ? '?cancelled=1' : '';
    return code ? `${base}${ORDER_PAGE_PATH}/${encodeURIComponent(code)}${cancelled}` : `${base}${ORDER_PAGE_PATH}`;
  }
}
