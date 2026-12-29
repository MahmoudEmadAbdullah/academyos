import { Controller, Get, Logger, OnModuleDestroy, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { NOTIFICATIONS_STUDENT_STREAM_PATH, STREAM_MAX_PER_USER, STREAM_PING_MS, STREAM_SESSION_CHECK_MS, STREAM_STALL_MS } from 'src/shared/constants';
import { requestLocale } from 'src/shared/i18n/request-locale';
import { RealtimeBusService } from 'src/infra/realtime/realtime-bus.service';
import { VerifyAccessSessionService } from 'src/domains/users/auth/sessions/services';
import { NotificationSignal, notificationChannel } from 'src/domains/notifications/inbox/notification-signal';
import { PresentNotificationsService, PresentedNotification, StreamOwner } from 'src/domains/notifications/stream/services';
import { RestStudentSessionGuard, RestStudentSessionRequest } from '../guards/rest-student-session.guard';
import { RestUserSessionGuard, RestUserSessionRequest } from '../guards/rest-user-session.guard';
import { NOTIFICATIONS_ROUTE, NOTIFICATIONS_STREAM_PATH } from '@academyos/constants';
import { NotificationRecipientType, SessionSubject } from '@academyos/enums';

interface StreamSession {
  owner: StreamOwner;
  key: string;
  sessionId: string;
  subject: string;
  subjectType: SessionSubject;
  expiresAt: number;
}

const REAUTH_BEFORE_MS = 30_000;

interface Connection {
  close: (event?: 'reauth' | 'reconnect') => void;
}

@Controller(NOTIFICATIONS_ROUTE)
export class RestNotificationsStreamController implements OnModuleDestroy {
  private readonly logger = new Logger(RestNotificationsStreamController.name);
  private readonly open = new Map<string, Connection[]>();

  constructor(
    private readonly realtimeBusService: RealtimeBusService,
    private readonly presentNotificationsService: PresentNotificationsService,
    private readonly verifyAccessSession: VerifyAccessSessionService,
  ) {}

  onModuleDestroy() {
    for (const list of this.open.values()) for (const connection of [...list]) connection.close('reconnect');
  }

  @UseGuards(RestUserSessionGuard)
  @Get(NOTIFICATIONS_STREAM_PATH)
  stream(@Req() req: RestUserSessionRequest, @Res() res: Response) {
    const session = req.userSession!;
    return this.pipe(req, res, {
      owner: { recipientType: NotificationRecipientType.USER, recipient: session.userId },
      key: `u:${session.userId}`,
      sessionId: session.sessionId,
      subject: session.userId,
      subjectType: SessionSubject.USER,
      expiresAt: session.expiresAt,
    });
  }

  @UseGuards(RestStudentSessionGuard)
  @Get(NOTIFICATIONS_STUDENT_STREAM_PATH)
  studentStream(@Req() req: RestStudentSessionRequest, @Res() res: Response) {
    const session = req.studentSession!;
    return this.pipe(req, res, {
      owner: { recipientType: NotificationRecipientType.ACCOUNT, recipient: session.platformAccount },
      key: `a:${session.platformAccount}`,
      sessionId: session.sessionId,
      subject: session.account,
      subjectType: SessionSubject.ACCOUNT,
      expiresAt: session.expiresAt,
    });
  }

  private async pipe(req: RestUserSessionRequest | RestStudentSessionRequest, res: Response, session: StreamSession) {
    const locale = requestLocale() ?? 'ar';
    const { owner } = session;
    const access = this.presentNotificationsService.access(owner);
    const rawLast = req.headers['last-event-id'];
    const lastEventId = (Array.isArray(rawLast) ? rawLast[0] : rawLast)?.trim() || null;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.flushHeaders?.();

    let closed = false;
    let stalledSince: number | null = null;
    const sent = new Set<string>();
    const timers: NodeJS.Timeout[] = [];

    const write = (chunk: string) => {
      if (closed) return;
      if (!res.write(chunk)) stalledSince ??= Date.now();
    };
    res.on('drain', () => (stalledSince = null));
    const emit = (event: string, data: unknown, id?: string) =>
      write(`${id ? `id: ${id}\n` : ''}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    const emitNotification = (item: PresentedNotification) => {
      if (sent.has(item._id)) return;
      sent.add(item._id);
      emit('notification', item, item._id);
    };

    let ready = false;
    const waiting: NotificationSignal[] = [];
    const handle = async (signal: NotificationSignal) => {
      if (signal.kind === 'read') return emit('read', { platform: signal.platform, ids: signal.ids });
      const item = await this.presentNotificationsService.one(owner, signal.id, locale, access).catch(() => null);
      if (item) emitNotification(item);
    };
    const unsubscribe = this.realtimeBusService.subscribe(notificationChannel(owner.recipientType, owner.recipient), (message) => {
      const signal = message as NotificationSignal;
      if (!ready) waiting.push(signal);
      else void handle(signal);
    });

    const connection: Connection = {
      close: (event) => {
        if (closed) return;
        if (event) emit(event, {});
        closed = true;
        timers.forEach(clearInterval);
        unsubscribe();
        const list = (this.open.get(session.key) ?? []).filter((item) => item !== connection);
        if (list.length) this.open.set(session.key, list);
        else this.open.delete(session.key);
        res.end();
      },
    };
    res.on('close', () => connection.close());

    this.open.set(session.key, [...(this.open.get(session.key) ?? []), connection]);
    for (let current = this.open.get(session.key)!; current.length > STREAM_MAX_PER_USER; current = this.open.get(session.key)!) {
      current[0].close('reconnect');
    }

    write('retry: 5000\n\n');
    emit('hello', {});

    if (lastEventId) {
      const missed = await this.presentNotificationsService.since(owner, lastEventId, locale, access).catch(() => null);
      if (!missed || missed.overflow) emit('resync', {});
      missed?.items.forEach(emitNotification);
    }
    ready = true;
    for (const signal of waiting.splice(0)) await handle(signal);

    timers.push(
      setInterval(() => {
        if (stalledSince && Date.now() - stalledSince > STREAM_STALL_MS) return connection.close();
        write(': ping\n\n');
      }, STREAM_PING_MS),
      setInterval(() => {
        this.verifyAccessSession
          .execute({ sessionId: session.sessionId, subject: session.subject, subjectType: session.subjectType })
          .catch(() => connection.close('reauth'));
      }, STREAM_SESSION_CHECK_MS),
    );
    timers.push(setTimeout(() => connection.close('reauth'), Math.max(5_000, session.expiresAt - Date.now() - REAUTH_BEFORE_MS)));

    this.logger.debug(`notifications stream open · ${session.key}`);
  }
}
