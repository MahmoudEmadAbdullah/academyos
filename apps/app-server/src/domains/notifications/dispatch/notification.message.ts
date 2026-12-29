import type { NotificationParams } from '../inbox/notification-catalog';
import { NotificationType } from '@academyos/enums';

export interface NotificationMessage {
  type: NotificationType;
  platform: string | null;
  params: NotificationParams;
  link: string | null;
  dedupeKey: string;
  actor?: string | null;
  recipients?: string[];
  courses?: string[];
  occurredAt: string;
}
