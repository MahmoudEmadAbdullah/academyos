import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MEETING_OAUTH_ROUTE } from 'src/shared/constants';
import { GoogleMeetProvider } from '../providers/google-meet.provider';
import { MeetingProviderClient } from '../providers/meeting-provider.types';
import { ZoomMeetingProvider } from '../providers/zoom.provider';
import { REST_API_PREFIX } from '@academyos/constants';
import { MeetingProvider } from '@academyos/enums';

@Injectable()
export class MeetingProvidersService {
  private readonly clients: ReadonlyMap<MeetingProvider, MeetingProviderClient>;

  constructor(
    zoom: ZoomMeetingProvider,
    googleMeet: GoogleMeetProvider,
    private readonly config: ConfigService,
  ) {
    this.clients = new Map<MeetingProvider, MeetingProviderClient>([
      [zoom.key, zoom],
      [googleMeet.key, googleMeet],
    ]);
  }

  get(provider: MeetingProvider): MeetingProviderClient {
    const client = this.clients.get(provider);
    if (!client) throw new Error(`unknown meeting provider ${provider}`);
    return client;
  }

  key(): string {
    return this.config.get<string>('paymentCredentialsKey') ?? '';
  }

  available(provider: MeetingProvider): boolean {
    return Boolean(this.key()) && this.get(provider).configured();
  }

  redirectUri(provider: MeetingProvider): string {
    const origin = (this.config.get<string>('publicApiOrigin') ?? '').replace(/\/+$/, '');
    return `${origin}/${REST_API_PREFIX}/${MEETING_OAUTH_ROUTE}/${provider}/callback`;
  }
}
