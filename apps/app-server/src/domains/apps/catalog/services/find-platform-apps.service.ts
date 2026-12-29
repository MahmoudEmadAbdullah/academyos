import { Injectable } from '@nestjs/common';
import { APP_CATEGORY_ACCESS, MEETING_FREE_LIMIT_MIN } from 'src/shared/constants';
import { FindPaymentCatalogService } from 'src/domains/commerce/payment-installations/services';
import type { PaymentProviderDefinition } from 'src/domains/commerce/payment-providers/payment-provider.types';
import { FindPlatformWhatsappService } from 'src/domains/guardians/services';
import { WhatsAppCloudService } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { FindMeetingConnectionsService, MeetingProvidersService } from '../../meetings/services';
import {
  AppCategory,
  AppState,
  MeetingConnectionStatus,
  MeetingProvider,
  PlatformAction,
  WhatsappConnectionStatus,
} from '@academyos/enums';

export interface PlatformAppEntry {
  id: string;
  category: AppCategory;
  state: AppState;
  editable: boolean;
  isNew: boolean;
  installationIds: string[];
  payment: PaymentProviderDefinition | null;
  meeting: {
    provider: MeetingProvider;
    freeLimitMin: number;
    email: string | null;
    displayName: string | null;
    freeTier: boolean | null;
  } | null;
  whatsapp: { phone: string | null; verifiedName: string | null } | null;
}

@Injectable()
export class FindPlatformAppsService {
  constructor(
    private readonly findPaymentCatalogService: FindPaymentCatalogService,
    private readonly findPlatformWhatsappService: FindPlatformWhatsappService,
    private readonly whatsAppCloudService: WhatsAppCloudService,
    private readonly findMeetingConnectionsService: FindMeetingConnectionsService,
    private readonly meetingProvidersService: MeetingProvidersService,
  ) {}

  async execute(platformId: string, access: { isOwner: boolean; actions: PlatformAction[] }): Promise<PlatformAppEntry[]> {
    const can = (action: PlatformAction) => access.isOwner || access.actions.includes(action);
    const opens = (category: AppCategory) => can(APP_CATEGORY_ACCESS[category].read);
    const writes = (category: AppCategory) => can(APP_CATEGORY_ACCESS[category].write);

    const [payments, whatsapp, meetings] = await Promise.all([
      opens(AppCategory.PAYMENTS) ? this.findPaymentCatalogService.execute(platformId) : null,
      opens(AppCategory.MESSAGING) ? this.findPlatformWhatsappService.byPlatform(platformId) : undefined,
      opens(AppCategory.MEETINGS) ? this.findMeetingConnectionsService.forPlatform(platformId) : null,
    ]);

    const apps: PlatformAppEntry[] = [];
    const base = { meeting: null, whatsapp: null, payment: null, installationIds: [] as string[], isNew: false };

    for (const { provider, installations } of payments ?? []) {
      apps.push({
        ...base,
        id: `payment:${provider.key}`,
        category: AppCategory.PAYMENTS,
        state: installations.length ? AppState.INSTALLED : AppState.AVAILABLE,
        editable: writes(AppCategory.PAYMENTS),
        installationIds: installations.map((installation) => String(installation._id)),
        payment: provider,
      });
    }

    if (whatsapp !== undefined) {
      const connected = whatsapp;
      apps.push({
        ...base,
        id: 'whatsapp',
        category: AppCategory.MESSAGING,
        state: connected
          ? connected.status === WhatsappConnectionStatus.BROKEN ? AppState.BROKEN : AppState.INSTALLED
          : this.whatsAppCloudService.signupConfig() ? AppState.AVAILABLE : AppState.UNAVAILABLE,
        editable: writes(AppCategory.MESSAGING),
        whatsapp: connected ? { phone: connected.displayPhone, verifiedName: connected.verifiedName } : null,
      });
    }

    if (meetings) {
      for (const provider of Object.values(MeetingProvider)) {
        const row = meetings.find((connection) => connection.provider === provider);
        apps.push({
          ...base,
          id: `meeting:${provider}`,
          category: AppCategory.MEETINGS,
          state: row
            ? row.status === MeetingConnectionStatus.BROKEN ? AppState.BROKEN : AppState.INSTALLED
            : this.meetingProvidersService.available(provider) ? AppState.AVAILABLE : AppState.UNAVAILABLE,
          editable: writes(AppCategory.MEETINGS),
          isNew: true,
          meeting: {
            provider,
            freeLimitMin: MEETING_FREE_LIMIT_MIN[provider],
            email: row?.email ?? null,
            displayName: row?.displayName ?? null,
            freeTier: row?.freeTier ?? null,
          },
        });
      }
    }

    return apps;
  }
}
