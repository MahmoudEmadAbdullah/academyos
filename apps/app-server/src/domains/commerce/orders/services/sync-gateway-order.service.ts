import { Injectable } from '@nestjs/common';
import { FindPaymentInstallationService, InstallationConfigService } from '../../payment-installations/services';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { OrderDocument } from '../schemas/order.schema';
import { FindPlatformOrderService } from './find-platform-order.service';
import { HandleGatewayEventService } from './handle-gateway-event.service';
import { OrderStatus } from '@academyos/enums';

@Injectable()
export class SyncGatewayOrderService {
  constructor(
    private readonly findPlatformOrderService: FindPlatformOrderService,
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly installationConfigService: InstallationConfigService,
    private readonly handleGatewayEventService: HandleGatewayEventService,
  ) {}

  async execute(platformId: string, code: string, platformAccountId: string): Promise<OrderDocument> {
    const order = await this.findPlatformOrderService.byCode(platformId, code, platformAccountId);
    const provider = getProvider(order.provider);

    if (order.status !== OrderStatus.PENDING || !provider.gateway || !order.providerRef) return order;

    const installation = await this.findPaymentInstallationService.execute(platformId, String(order.installation));
    const event = await provider.gateway.fetchStatus(order.providerRef, this.installationConfigService.resolve(installation));
    if (event) await this.handleGatewayEventService.execute(installation, event, 'sync');

    return this.findPlatformOrderService.byCode(platformId, code, platformAccountId);
  }
}
