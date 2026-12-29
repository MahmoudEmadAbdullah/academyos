import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NOTIFICATION_TYPES, type SupportedLocale } from 'src/shared/constants';
import { notificationLabel } from '../notification-catalog';
import { NotificationPreference, NotificationPreferenceDocument } from '../schemas/notification-preference.schema';
import { NotificationType, NotificationUrgency } from '@academyos/enums';

export interface NotificationPreferenceRow {
  type: NotificationType;
  group: string;
  name: string;
  hint: string;
  enabled: boolean;
  locked: boolean;
}

const CONFIGURABLE = (Object.keys(NOTIFICATION_TYPES) as NotificationType[]).filter(
  (type) => NOTIFICATION_TYPES[type].audience !== 'student' && notificationLabel(type, 'ar'),
);
const lockedType = (type: NotificationType) => NOTIFICATION_TYPES[type].urgency === NotificationUrgency.HIGH;

@Injectable()
export class NotificationPreferencesService {
  constructor(@InjectModel(NotificationPreference.name) private readonly model: Model<NotificationPreferenceDocument>) {}

  async list(userId: string, locale: SupportedLocale): Promise<NotificationPreferenceRow[]> {
    const disabled = await this.disabled([userId]);
    const mine = disabled.get(userId) ?? new Set<string>();
    return CONFIGURABLE.map((type) => {
      const label = notificationLabel(type, locale)!;
      const locked = lockedType(type);
      return { type, group: label.group, name: label.name, hint: label.hint, locked, enabled: locked || !mine.has(type) };
    });
  }

  async save(userId: string, disabled: string[]): Promise<void> {
    const types = [...new Set(disabled)];
    const unknown = types.filter((type) => !CONFIGURABLE.includes(type as NotificationType));
    if (unknown.length) throw new BadRequestException('نوع إشعار غير معروف');
    if (types.some((type) => lockedType(type as NotificationType))) throw new BadRequestException('لا يمكن إيقاف الإشعارات العاجلة');
    await this.model.updateOne({ user: new Types.ObjectId(userId) }, { $set: { disabled: types } }, { upsert: true });
  }

  async disabled(userIds: string[]): Promise<Map<string, Set<string>>> {
    if (!userIds.length) return new Map();
    const rows = await this.model
      .find({ user: { $in: userIds.map((id) => new Types.ObjectId(id)) } }, { user: 1, disabled: 1 })
      .lean<{ user: Types.ObjectId; disabled: string[] }[]>();
    return new Map(rows.map((row) => [String(row.user), new Set(row.disabled)]));
  }
}
