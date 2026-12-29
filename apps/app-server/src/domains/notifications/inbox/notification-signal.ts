import { NotificationRecipientType } from '@academyos/enums';

export const notificationChannel = (recipientType: NotificationRecipientType, recipient: string): string =>
  `ntf:${recipientType === NotificationRecipientType.USER ? 'u' : 'a'}:${recipient}`;

export type NotificationSignal =
  | { kind: 'notification'; id: string }
  | { kind: 'read'; platform: string | null; ids: string[] | null };
