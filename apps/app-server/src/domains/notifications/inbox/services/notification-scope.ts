import { Types } from 'mongoose';
import { NotificationRecipientType, PlatformAction } from '@academyos/enums';

export interface NotificationOwner {
  recipientType: NotificationRecipientType;
  recipient: string;
  platform: string | null;
  withAccount?: boolean;
}

export type NotificationVisibility = PlatformAction[] | 'all';

export function ownerFilter(owner: NotificationOwner, visible: NotificationVisibility): Record<string, unknown> {
  return {
    recipientType: owner.recipientType,
    recipient: new Types.ObjectId(owner.recipient),
    platform: owner.platform
      ? owner.withAccount
        ? { $in: [new Types.ObjectId(owner.platform), null] }
        : new Types.ObjectId(owner.platform)
      : null,
    ...(visible === 'all' ? {} : { $or: [{ requiredAction: null }, { requiredAction: { $in: visible } }] }),
  };
}
