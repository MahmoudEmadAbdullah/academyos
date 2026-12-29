import { ResolvePlatformActionsService } from 'src/domains/platforms/platform-permissions/services';
import { inScope } from 'src/shared/utils/staff-scope.util';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NOTIFICATION_GROUP_TYPES, NOTIFICATION_GROUP_WINDOW_MS, NOTIFICATION_RECIPIENTS_MAX, type NotificationAudience, NOTIFICATION_TTL_DAYS, NOTIFICATION_TYPES } from 'src/shared/constants';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import {
  PlatformPermission,
  PlatformPermissionDocument,
} from 'src/domains/platforms/platform-permissions/schemas/platform-permission.schema';
import { cleanNotificationParams, safeNotificationLink } from '../../inbox/notification-catalog';
import { Notification, NotificationDocument } from '../../inbox/schemas/notification.schema';
import { NotificationPreferencesService } from '../../inbox/services/notification-preferences.service';
import { RealtimeBusService } from 'src/infra/realtime/realtime-bus.service';
import { NotificationSignal, notificationChannel } from '../../inbox/notification-signal';
import { NotificationMessage } from '../notification.message';
import {
  NotificationRecipientType,
  NotificationUrgency,
  PlatformPermissionStatus,
  PlatformRoleKey,
} from '@academyos/enums';

type MemberRole = { key: PlatformRoleKey | null; actions: string[]; deleted?: boolean } | null;

const DUPLICATE_KEY = 11000;

@Injectable()
export class DispatchNotificationService {
  private readonly logger = new Logger(DispatchNotificationService.name);

  constructor(
    @InjectModel(Notification.name) private readonly model: Model<NotificationDocument>,
    @InjectModel(PlatformPermission.name) private readonly permissionModel: Model<PlatformPermissionDocument>,
    private readonly resolvePlatformActionsService: ResolvePlatformActionsService,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly realtimeBusService: RealtimeBusService,
    private readonly notificationPreferencesService: NotificationPreferencesService,
  ) {}

  async execute(message: NotificationMessage): Promise<number> {
    const definition = NOTIFICATION_TYPES[message.type];
    const account = definition?.audience === 'account';
    if (!definition || (!account && !Types.ObjectId.isValid(message.platform ?? ''))) {
      this.logger.warn(`notification dropped · unknown type or platform · ${message.type}`);
      return 0;
    }

    const student = definition.audience === 'student';
    let recipients = student
      ? await this.students(message.platform!, message.recipients ?? [])
      : account
        ? this.users(message.recipients ?? [])
        : definition.audience === 'self'
          ? await this.members(message.platform!, message.recipients ?? [])
          : (await this.recipients(message.platform!, definition.audience, definition.requiredAction, message.courses ?? [])).filter(
              (user) => user !== message.actor,
            );

    if (!student && definition.urgency !== NotificationUrgency.HIGH && recipients.length) {
      const disabled = await this.notificationPreferencesService.disabled(recipients);
      recipients = recipients.filter((user) => !disabled.get(user)?.has(message.type));
    }
    if (!recipients.length) return 0;

    const recipientType = student ? NotificationRecipientType.ACCOUNT : NotificationRecipientType.USER;
    const platform = account ? null : new Types.ObjectId(message.platform!);
    const params = cleanNotificationParams(message.params);
    const link = safeNotificationLink(message.link);
    const occurredAt = new Date(message.occurredAt);
    const expireAt = new Date((Number.isNaN(occurredAt.getTime()) ? Date.now() : occurredAt.getTime()) + NOTIFICATION_TTL_DAYS * 86_400_000);
    const previous = NOTIFICATION_GROUP_TYPES.has(message.type) ? await this.groupable(recipientType, recipients, platform, message.type) : new Map<string, { _id: Types.ObjectId; count: number }>();

    let rows: NotificationDocument[];
    try {
      rows = await this.model.insertMany(
        recipients.map((user) => ({
          recipientType,
          recipient: new Types.ObjectId(user),
          platform,
          type: message.type,
          params,
          link,
          requiredAction: definition.requiredAction,
          urgency: definition.urgency,
          count: (previous.get(user)?.count ?? 0) + 1,
          dedupeKey: `${message.dedupeKey}:${user}`,
          expireAt,
        })),
        { ordered: false },
      );
    } catch (error) {
      const bulk = error as { code?: number; writeErrors?: { code?: number; err?: { code?: number } }[]; insertedDocs?: unknown[] };
      const errors = bulk.writeErrors ?? (bulk.code ? [{ code: bulk.code }] : []);
      if (!errors.length || errors.some((item) => (item.code ?? item.err?.code) !== DUPLICATE_KEY)) throw error;
      rows = (bulk.insertedDocs ?? []) as NotificationDocument[];
    }

    const merged = rows.map((row) => previous.get(String(row.recipient))?._id).filter((id): id is Types.ObjectId => Boolean(id));
    if (merged.length) await this.model.deleteMany({ _id: { $in: merged } });

    for (const row of rows) {
      const signal: NotificationSignal = { kind: 'notification', id: String(row._id) };
      void this.realtimeBusService.publish(notificationChannel(row.recipientType, String(row.recipient)), signal);
    }
    return rows.length;
  }

  private async groupable(recipientType: NotificationRecipientType, recipients: string[], platform: Types.ObjectId | null, type: string) {
    const rows = await this.model
      .find({
        recipientType,
        recipient: { $in: recipients.map((id) => new Types.ObjectId(id)) },
        platform,
        type,
        readAt: null,
        createdAt: { $gte: new Date(Date.now() - NOTIFICATION_GROUP_WINDOW_MS) },
      })
      .sort({ _id: -1 })
      .select('recipient count')
      .lean<{ _id: Types.ObjectId; recipient: Types.ObjectId; count?: number }[]>();
    const latest = new Map<string, { _id: Types.ObjectId; count: number }>();
    for (const row of rows) if (!latest.has(String(row.recipient))) latest.set(String(row.recipient), { _id: row._id, count: row.count ?? 1 });
    return latest;
  }

  private users(ids: string[]): string[] {
    return [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id)).slice(0, NOTIFICATION_RECIPIENTS_MAX);
  }

  private async students(platformId: string, ids: string[]): Promise<string[]> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id)).slice(0, NOTIFICATION_RECIPIENTS_MAX);
    if (!valid.length) return [];
    const rows = await this.accountModel
      .find({ _id: { $in: valid.map((id) => new Types.ObjectId(id)) }, platform: new Types.ObjectId(platformId), deleted: false })
      .select('_id')
      .lean();
    return rows.map((row) => String(row._id));
  }

  private async members(platformId: string, ids: string[]): Promise<string[]> {
    const valid = this.users(ids);
    if (!valid.length) return [];
    const rows = await this.permissionModel
      .find({
        platform: new Types.ObjectId(platformId),
        user: { $in: valid.map((id) => new Types.ObjectId(id)) },
        status: PlatformPermissionStatus.ACCEPTED,
        deleted: false,
      })
      .select('user')
      .lean();
    return rows.map((row) => String(row.user));
  }

  private async recipients(
    platformId: string,
    audience: NotificationAudience,
    requiredAction: string | null,
    courses: string[],
  ): Promise<string[]> {
    const members = await this.permissionModel
      .find({ platform: new Types.ObjectId(platformId), status: PlatformPermissionStatus.ACCEPTED, deleted: false })
      .select('user role courseScope')
      .populate({ path: 'role', select: 'key actions actionsVersion deleted' });

    const allowed = members.filter((member) => {
      const role = member.role as unknown as MemberRole;
      if (!role || role.deleted) return false;
      if (role.key === PlatformRoleKey.OWNER) return true;
      return audience === 'team' && !!requiredAction && role.actions.includes(requiredAction);
    });

    const result: string[] = [];
    for (const member of allowed) {
      if (!member.courseScope) {
        result.push(String(member.user));
        continue;
      }
      if (!courses.length) continue;
      const access = await this.resolvePlatformActionsService.execute(String(member.user), platformId).catch(() => null);
      if (access && courses.every((course) => inScope(access.scope, course))) result.push(String(member.user));
    }
    return result;
  }
}
