import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MEETING_POPUP_RETURN_PATH } from 'src/shared/constants';
import { seal } from 'src/shared/utils/secret-box.util';
import { MeetingApiError } from '../providers/meeting-provider.types';
import { MeetingConnection, MeetingConnectionDocument } from '../schemas/meeting-connection.schema';
import { signMeetingState, verifyMeetingState } from '../utils/meeting-oauth.util';
import { MeetingProvidersService } from './meeting-providers.service';
import { MeetingConnectionStatus, MeetingErrorCode, MeetingProvider } from '@academyos/enums';

export type MeetingConnectResult = 'connected' | 'denied' | 'failed' | 'expired';

@Injectable()
export class ConnectMeetingAppService {
  private readonly logger = new Logger(ConnectMeetingAppService.name);

  constructor(
    @InjectModel(MeetingConnection.name) private readonly model: Model<MeetingConnectionDocument>,
    private readonly providers: MeetingProvidersService,
    private readonly config: ConfigService,
  ) {}

  start(input: { platform: string; subdomain: string; user: string; provider: MeetingProvider; popup?: boolean }): string {
    if (!this.providers.available(input.provider)) {
      throw new BadRequestException({ code: MeetingErrorCode.NOT_CONFIGURED, message: 'هذا التطبيق غير متاح حاليًّا — يُرجى التواصل مع الدعم' });
    }
    const state = signMeetingState(
      { provider: input.provider, platform: input.platform, subdomain: input.subdomain, user: input.user, popup: Boolean(input.popup) },
      this.providers.key(),
    );
    return this.providers.get(input.provider).authorizeUrl(state, this.providers.redirectUri(input.provider));
  }

  async complete(provider: MeetingProvider, input: { code?: string; state?: string; error?: string }): Promise<{ target: string; result: MeetingConnectResult }> {
    const dashboard = (this.config.get<string>('dashboardOrigin') ?? '').replace(/\/+$/, '');
    const state = this.providers.available(provider) ? verifyMeetingState(input.state ?? '', provider, this.providers.key()) : null;
    const back = (result: MeetingConnectResult) => ({
      target: !state
        ? `${dashboard}/platform`
        : state.popup
          ? `${dashboard}${MEETING_POPUP_RETURN_PATH}?${new URLSearchParams({ meeting: provider, result, platform: state.subdomain })}`
          : `${dashboard}/platform/${encodeURIComponent(state.subdomain)}/apps?${new URLSearchParams({ meeting: provider, result })}`,
      result,
    });

    if (!state) return back('expired');
    if (input.error || !input.code) return back('denied');

    const client = this.providers.get(provider);
    const key = this.providers.key();
    try {
      const tokens = await client.exchangeCode(input.code, this.providers.redirectUri(provider));
      if (!tokens.refreshToken) throw new MeetingApiError(`${provider}: no refresh token`);
      const identity = await client.identity(tokens);

      await this.model.updateOne(
        { platform: new Types.ObjectId(state.platform), provider },
        {
          $set: {
            externalUserId: identity.id,
            email: identity.email,
            displayName: identity.name,
            freeTier: identity.freeTier,
            accessToken: seal(tokens.accessToken, key),
            accessExpiresAt: new Date(Date.now() + tokens.expiresInSec * 1000),
            refreshToken: seal(tokens.refreshToken, key),
            status: MeetingConnectionStatus.CONNECTED,
            lastError: null,
            connectedBy: new Types.ObjectId(state.user),
          },
        },
        { upsert: true },
      );
      return back('connected');
    } catch (error) {
      this.logger.warn(`meeting connect failed · ${provider} · ${state.platform} · ${(error as Error).message}`);
      return back(error instanceof MeetingApiError && error.auth ? 'denied' : 'failed');
    }
  }
}
