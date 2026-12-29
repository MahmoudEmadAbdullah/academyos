import { BadRequestException, HttpException, Injectable, Logger } from '@nestjs/common';
import { CreatedMeeting, MeetingApiError, MeetingFields } from '../providers/meeting-provider.types';
import { MeetingConnectionDocument } from '../schemas/meeting-connection.schema';
import { FindMeetingConnectionsService } from './find-meeting-connections.service';
import { MeetingProvidersService } from './meeting-providers.service';
import { MeetingTokenService } from './meeting-token.service';
import { MeetingConnectionStatus, MeetingErrorCode, MeetingProvider } from '@academyos/enums';

export interface MeetingRef {
  provider: MeetingProvider;
  externalId: string;
}

@Injectable()
export class ScheduleMeetingsService {
  private readonly logger = new Logger(ScheduleMeetingsService.name);

  constructor(
    private readonly providers: MeetingProvidersService,
    private readonly connections: FindMeetingConnectionsService,
    private readonly tokens: MeetingTokenService,
  ) {}

  async create(platform: string, provider: MeetingProvider, sessions: MeetingFields[]): Promise<CreatedMeeting[]> {
    const connection = await this.usable(platform, provider);
    const client = this.providers.get(provider);
    const created: CreatedMeeting[] = [];
    try {
      for (const fields of sessions) {
        created.push(await client.create(await this.tokens.accessToken(connection), fields));
      }
      return created;
    } catch (error) {
      await this.remove(platform, created.map((meeting) => ({ provider, externalId: meeting.externalId })));
      throw this.failure(connection, error);
    }
  }

  async update(platform: string, meeting: MeetingRef, fields: MeetingFields): Promise<void> {
    await this.bestEffort(platform, meeting.provider, 'update', async (token) => {
      await this.providers.get(meeting.provider).update(token, meeting.externalId, fields);
    });
  }

  async remove(platform: string, meetings: MeetingRef[]): Promise<void> {
    const byProvider = new Map<MeetingProvider, string[]>();
    for (const meeting of meetings) byProvider.set(meeting.provider, [...(byProvider.get(meeting.provider) ?? []), meeting.externalId]);
    for (const [provider, ids] of byProvider) {
      await this.bestEffort(platform, provider, 'remove', async (token) => {
        for (const id of ids) await this.providers.get(provider).remove(token, id);
      });
    }
  }

  private async usable(platform: string, provider: MeetingProvider): Promise<MeetingConnectionDocument> {
    if (!this.providers.available(provider)) {
      throw new BadRequestException({ code: MeetingErrorCode.NOT_CONFIGURED, message: 'هذا التطبيق غير متاح حاليًّا — يُرجى التواصل مع الدعم' });
    }
    const connection = await this.connections.byProvider(platform, provider);
    if (!connection) {
      throw new BadRequestException({ code: MeetingErrorCode.NOT_CONNECTED, message: 'يُرجى ربط الحساب أولًا من صفحة التطبيقات' });
    }
    if (connection.status === MeetingConnectionStatus.BROKEN) {
      throw new BadRequestException({ code: MeetingErrorCode.BROKEN, message: 'انقطع الربط مع الحساب، يُرجى إعادة ربطه من صفحة التطبيقات' });
    }
    return connection;
  }

  private failure(connection: MeetingConnectionDocument, error: unknown): HttpException {
    if (error instanceof HttpException) return error;
    this.logger.warn(`meeting create failed · ${connection.provider} · ${connection.platform} · ${(error as Error).message}`);
    if (error instanceof MeetingApiError && error.auth) {
      void this.tokens.markBroken(connection, error.message);
      return new BadRequestException({ code: MeetingErrorCode.BROKEN, message: 'انقطع الربط مع الحساب، يُرجى إعادة ربطه من صفحة التطبيقات' });
    }
    return new BadRequestException({ code: MeetingErrorCode.CREATE_FAILED, message: 'تعذّر إنشاء الاجتماع، يُرجى المحاولة مرة أخرى' });
  }

  private async bestEffort(platform: string, provider: MeetingProvider, label: string, run: (token: string) => Promise<void>): Promise<void> {
    const connection = await this.connections.byProvider(platform, provider);
    if (!connection || connection.status === MeetingConnectionStatus.BROKEN || !this.providers.available(provider)) return;
    try {
      await run(await this.tokens.accessToken(connection));
    } catch (error) {
      if (error instanceof MeetingApiError && error.auth) await this.tokens.markBroken(connection, error.message);
      this.logger.warn(`meeting ${label} failed · ${provider} · ${platform} · ${(error as Error).message}`);
    }
  }
}
