import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { open, seal } from 'src/shared/utils/secret-box.util';
import { MeetingApiError } from '../providers/meeting-provider.types';
import { MeetingConnection, MeetingConnectionDocument } from '../schemas/meeting-connection.schema';
import { MeetingProvidersService } from './meeting-providers.service';
import { MeetingConnectionStatus } from '@academyos/enums';

const REFRESH_MARGIN_MS = 2 * 60_000;

@Injectable()
export class MeetingTokenService {
  private readonly logger = new Logger(MeetingTokenService.name);
  private readonly inflight = new Map<string, Promise<string>>();

  constructor(
    @InjectModel(MeetingConnection.name) private readonly model: Model<MeetingConnectionDocument>,
    private readonly providers: MeetingProvidersService,
  ) {}

  async accessToken(connection: MeetingConnectionDocument): Promise<string> {
    if (connection.accessExpiresAt.getTime() - Date.now() > REFRESH_MARGIN_MS) {
      return open(connection.accessToken, this.providers.key());
    }
    const id = String(connection._id);
    const running = this.inflight.get(id);
    if (running) return running;
    const task = this.refresh(connection).finally(() => this.inflight.delete(id));
    this.inflight.set(id, task);
    return task;
  }

  refreshToken(connection: MeetingConnectionDocument): string {
    return open(connection.refreshToken, this.providers.key());
  }

  async markBroken(connection: MeetingConnectionDocument, reason: string): Promise<void> {
    await this.model.updateOne(
      { _id: connection._id, status: MeetingConnectionStatus.CONNECTED },
      { $set: { status: MeetingConnectionStatus.BROKEN, lastError: reason.slice(0, 300) } },
    );
  }

  private async refresh(connection: MeetingConnectionDocument): Promise<string> {
    const key = this.providers.key();
    const previous = connection.refreshToken.data;
    try {
      const tokens = await this.providers.get(connection.provider).refresh(open(connection.refreshToken, key));
      const accessExpiresAt = new Date(Date.now() + tokens.expiresInSec * 1000);
      await this.model.updateOne(
        { _id: connection._id, 'refreshToken.data': previous },
        {
          $set: {
            accessToken: seal(tokens.accessToken, key),
            accessExpiresAt,
            ...(tokens.refreshToken ? { refreshToken: seal(tokens.refreshToken, key) } : {}),
            status: MeetingConnectionStatus.CONNECTED,
            lastError: null,
          },
        },
      );
      return tokens.accessToken;
    } catch (error) {
      if (error instanceof MeetingApiError && error.auth) {
        const fresh = await this.model.findById(connection._id);
        if (fresh && fresh.refreshToken.data !== previous && fresh.accessExpiresAt.getTime() > Date.now()) {
          return open(fresh.accessToken, key);
        }
        this.logger.warn(`meeting token refresh rejected · ${connection.provider} · ${connection.platform} · ${error.message}`);
        await this.markBroken(connection, error.message);
      }
      throw error;
    }
  }
}
