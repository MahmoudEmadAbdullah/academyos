import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import {
  LEAK_FUZZY_MIN_DIGITS,
  LEAK_MIN_DIGITS,
  LeakMatch,
  byMatchStrength,
  leakDigits,
  matchLeakDigits,
} from '../utils/leak-digits.util';
import { PlatformAccountStatus, SessionSubject } from '@academyos/enums';

export interface LeakDevice {
  name: string | null;
  userAgent: string | null;
  ip: string | null;
  lastUsedAt: Date;
  active: boolean;
}

export interface LeakLessonView {
  lesson: string;
  title: string;
  courseTitle: string | null;
  watchedSec: number;
  durationSec: number;
  lastWatchedAt: Date | null;
}

export interface LeakSuspect {
  platformAccount: string;
  name: string;
  email: string | null;
  phone: string;
  status: PlatformAccountStatus;
  joinedAt: Date | null;
  match: LeakMatch;
  devices: LeakDevice[];
  views: LeakLessonView[];
  watchedLesson: boolean | null;
}

export interface LeakTrace {
  digits: string;
  suspects: LeakSuspect[];
  truncated: boolean;
}

const MAX_SUSPECTS = 8;
const MAX_DEVICES = 5;
const MAX_VIEWS = 5;

type SessionRow = {
  platformAccount: Types.ObjectId;
  deviceName?: string | null;
  userAgent?: string | null;
  ip?: string | null;
  lastUsedAt: Date;
  revokedAt?: Date | null;
  absoluteExpiresAt: Date;
};

type ProgressRow = {
  platformAccount: Types.ObjectId;
  lesson: Types.ObjectId;
  course: Types.ObjectId;
  watchedSec: number;
  durationSec: number;
  lastBeatAt?: Date | null;
  updatedAt?: Date;
};

@Injectable()
export class TraceLeakService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
  ) {}

  async execute(platformId: string, input: { digits: string; lesson?: string | null }): Promise<LeakTrace> {
    const digits = leakDigits(input.digits);
    if (digits.length < LEAK_MIN_DIGITS) {
      throw new BadRequestException(`يُرجى إدخال ${LEAK_MIN_DIGITS} أرقام على الأقل من الرقم الظاهر في التسريب`);
    }

    const platform = new Types.ObjectId(platformId);
    const lessonId = input.lesson && Types.ObjectId.isValid(input.lesson) ? new Types.ObjectId(input.lesson) : null;

    const fuzzy = digits.length >= LEAK_FUZZY_MIN_DIGITS;
    const accounts = await this.accountModel
      .find({ platform, deleted: false, phone: fuzzy ? { $type: 'string' } : { $regex: digits } })
      .select('displayName phone status joinedAt account')
      .populate<{ account: { fullname?: string; email?: string | null } | null }>({ path: 'account', select: 'fullname email' })
      .lean();

    const matched = accounts
      .map((account) => ({ account, match: matchLeakDigits(digits, account.phone) }))
      .filter((row): row is { account: (typeof accounts)[number]; match: LeakMatch } => row.match !== null)
      .sort((a, b) => byMatchStrength(a.match, b.match));

    const shown = matched.slice(0, MAX_SUSPECTS);
    const ids = shown.map((row) => row.account._id as Types.ObjectId);

    const [sessions, progress] = await Promise.all([this.sessionsOf(ids), this.progressOf(platform, ids)]);
    const titles = await this.titlesOf(platform, progress);

    return {
      digits,
      truncated: matched.length > shown.length,
      suspects: shown.map(({ account, match }) => {
        const key = String(account._id);
        const rows = progress.filter((row) => String(row.platformAccount) === key);
        const target = lessonId ? rows.find((row) => String(row.lesson) === String(lessonId)) : undefined;

        const ordered = [...(target ? [target] : []), ...rows.filter((row) => row !== target)].slice(0, MAX_VIEWS);

        return {
          platformAccount: key,
          name: account.displayName || account.account?.fullname || '',
          email: account.account?.email ?? null,
          phone: account.phone ?? '',
          status: account.status,
          joinedAt: account.joinedAt ?? null,
          match,
          devices: sessions
            .filter((row) => String(row.platformAccount) === key)
            .slice(0, MAX_DEVICES)
            .map((row) => ({
              name: row.deviceName ?? null,
              userAgent: row.userAgent ?? null,
              ip: row.ip ?? null,
              lastUsedAt: row.lastUsedAt,
              active: !row.revokedAt && row.absoluteExpiresAt.getTime() > Date.now(),
            })),
          views: ordered.map((row) => ({
            lesson: String(row.lesson),
            title: titles.lessons.get(String(row.lesson)) ?? '',
            courseTitle: titles.courses.get(String(row.course)) ?? null,
            watchedSec: Math.round(row.watchedSec ?? 0),
            durationSec: Math.round(row.durationSec ?? 0),
            lastWatchedAt: row.lastBeatAt ?? row.updatedAt ?? null,
          })),
          watchedLesson: lessonId ? Boolean(target) : null,
        };
      }),
    };
  }

  private async sessionsOf(ids: Types.ObjectId[]): Promise<SessionRow[]> {
    if (!ids.length) return [];
    return this.connection
      .model('AuthSession')
      .find({ subjectType: SessionSubject.ACCOUNT, platformAccount: { $in: ids } })
      .sort({ lastUsedAt: -1 })
      .select('platformAccount deviceName userAgent ip lastUsedAt revokedAt absoluteExpiresAt')
      .lean<SessionRow[]>();
  }

  private async progressOf(platform: Types.ObjectId, ids: Types.ObjectId[]): Promise<ProgressRow[]> {
    if (!ids.length) return [];
    return this.connection
      .model('LessonProgress')
      .find({ platform, platformAccount: { $in: ids }, watchedSec: { $gt: 0 } })
      .sort({ lastBeatAt: -1 })
      .limit(400)
      .select('platformAccount lesson course watchedSec durationSec lastBeatAt updatedAt')
      .lean<ProgressRow[]>();
  }

  private async titlesOf(
    platform: Types.ObjectId,
    rows: ProgressRow[],
  ): Promise<{ lessons: Map<string, string>; courses: Map<string, string> }> {
    const unique = (values: Types.ObjectId[]) => [...new Set(values.map(String))].map((id) => new Types.ObjectId(id));
    if (!rows.length) return { lessons: new Map(), courses: new Map() };

    const [lessons, courses] = await Promise.all([
      this.connection
        .model('Lesson')
        .find({ _id: { $in: unique(rows.map((row) => row.lesson)) }, platform })
        .select('title')
        .lean<{ _id: Types.ObjectId; title: string }[]>(),
      this.connection
        .model('Course')
        .find({ _id: { $in: unique(rows.map((row) => row.course)) }, platform })
        .select('title')
        .lean<{ _id: Types.ObjectId; title: string }[]>(),
    ]);

    return {
      lessons: new Map(lessons.map((row) => [String(row._id), row.title] as const)),
      courses: new Map(courses.map((row) => [String(row._id), row.title] as const)),
    };
  }
}
