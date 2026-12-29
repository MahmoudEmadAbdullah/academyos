import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { type SupportedLocale } from 'src/shared/constants';
import { ResolvePlatformActionsService } from 'src/domains/platforms/platform-permissions/services';
import { renderStored } from '../../inbox/notification-catalog';
import { Notification, NotificationDocument } from '../../inbox/schemas/notification.schema';
import { NotificationRecipientType, PlatformAction } from '@academyos/enums';

export interface PresentedNotification {
  _id: string;
  platform: string | null;
  type: string;
  title: string;
  body: string;
  link: string | null;
  urgency: string;
  readAt: Date | null;
  createdAt: Date;
}

export interface StreamOwner {
  recipientType: NotificationRecipientType;
  recipient: string;
}

export const STREAM_RESUME_MAX = 50;

const ACCESS_TTL_MS = 60_000;

type Lean = Notification & { _id: Types.ObjectId };

@Injectable()
export class PresentNotificationsService {
  constructor(
    @InjectModel(Notification.name) private readonly model: Model<NotificationDocument>,
    private readonly resolvePlatformActionsService: ResolvePlatformActionsService,
  ) {}

  access(owner: StreamOwner) {
    if (owner.recipientType === NotificationRecipientType.ACCOUNT) return (): Promise<PlatformAction[] | 'all' | null> => Promise.resolve('all');
    const cache = new Map<string, { at: number; visible: PlatformAction[] | 'all' | null }>();
    return async (platform: string): Promise<PlatformAction[] | 'all' | null> => {
      const hit = cache.get(platform);
      if (hit && Date.now() - hit.at < ACCESS_TTL_MS) return hit.visible;
      const visible = await this.resolvePlatformActionsService
        .execute(owner.recipient, platform)
        .then((access) => (access.isOwner ? ('all' as const) : access.actions))
        .catch(() => null);
      cache.set(platform, { at: Date.now(), visible });
      return visible;
    };
  }

  async one(owner: StreamOwner, id: string, locale: SupportedLocale, access: ReturnType<PresentNotificationsService['access']>) {
    if (!Types.ObjectId.isValid(id)) return null;
    const row = await this.model
      .findOne({ _id: new Types.ObjectId(id), recipientType: owner.recipientType, recipient: new Types.ObjectId(owner.recipient) })
      .lean<Lean>();
    return row ? this.visible(row, locale, access) : null;
  }

  async since(owner: StreamOwner, lastId: string, locale: SupportedLocale, access: ReturnType<PresentNotificationsService['access']>) {
    if (!Types.ObjectId.isValid(lastId)) return { items: [] as PresentedNotification[], overflow: false };
    const rows = await this.model
      .find({ _id: { $gt: new Types.ObjectId(lastId) }, recipientType: owner.recipientType, recipient: new Types.ObjectId(owner.recipient) })
      .sort({ _id: 1 })
      .limit(STREAM_RESUME_MAX + 1)
      .lean<Lean[]>();
    const items: PresentedNotification[] = [];
    for (const row of rows.slice(0, STREAM_RESUME_MAX)) {
      const shown = await this.visible(row, locale, access);
      if (shown) items.push(shown);
    }
    return { items, overflow: rows.length > STREAM_RESUME_MAX };
  }

  private async visible(row: Lean, locale: SupportedLocale, access: ReturnType<PresentNotificationsService['access']>) {
    if (row.platform) {
      const visible = await access(String(row.platform));
      if (!visible) return null;
      if (visible !== 'all' && row.requiredAction && !(visible as string[]).includes(row.requiredAction)) return null;
    }
    return {
      _id: String(row._id),
      platform: row.platform ? String(row.platform) : null,
      type: row.type,
      ...renderStored(row, locale),
      link: row.link,
      urgency: row.urgency,
      readAt: row.readAt,
      createdAt: row.createdAt!,
    } satisfies PresentedNotification;
  }
}
