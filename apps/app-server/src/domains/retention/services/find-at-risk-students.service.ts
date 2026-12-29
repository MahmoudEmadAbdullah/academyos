import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationHelperService, PaginationInfo } from 'src/shared/helpers/services';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { Entitlement, EntitlementDocument } from 'src/domains/courses/access/schemas/entitlement.schema';
import { Course, CourseDocument } from 'src/domains/courses/courses/schemas/course.schema';
import { Lesson, LessonDocument } from 'src/domains/courses/courses/schemas/lesson.schema';
import { READY_LESSON_FILTER } from 'src/domains/courses/courses/utils/lesson-ready.util';
import {
  LessonProgress,
  LessonProgressDocument,
} from 'src/domains/courses/progress/schemas/lesson-progress.schema';
import { StudentNudge, StudentNudgeDocument } from '../schemas/student-nudge.schema';
import { RiskAssessment, assessRisk } from '../utils/assess-risk.util';
import { FindStudentContactsService, StudentContact } from './find-student-contacts.service';
import { CourseStatus, EntitlementScope, NudgeKind, RiskLevel, RiskReason } from '@academyos/enums';

export interface AtRiskStudent extends RiskAssessment {
  platformAccount: string;
  contact: StudentContact;
  lastActivityAt: Date | null;
  endsAt: Date | null;
  progressPercent: number;
  lastNudgeAt: Date | null;
}

export type RiskRow = Omit<AtRiskStudent, 'contact' | 'lastNudgeAt'>;

export interface AtRiskSummary {
  total: number;
  high: number;
  neverStarted: number;
  inactive: number;
  expiring: number;
}

export interface AtRiskResult {
  summary: AtRiskSummary;
  students: AtRiskStudent[];
  pagination: PaginationInfo;
}

interface Access {
  since: Date;
  endsAt: Date | null | undefined;
  all: boolean;
  courses: Set<string>;
}

const MAX_LIMIT = 50;

@Injectable()
export class FindAtRiskStudentsService {
  constructor(
    @InjectModel(Entitlement.name) private readonly entitlementModel: Model<EntitlementDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    @InjectModel(StudentNudge.name) private readonly nudgeModel: Model<StudentNudgeDocument>,
    private readonly findStudentContactsService: FindStudentContactsService,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(
    platformId: string,
    options: { reason?: RiskReason | null; page?: number; limit?: number } = {},
  ): Promise<AtRiskResult> {
    const platform = new Types.ObjectId(platformId);
    const page = Math.max(1, Math.floor(options.page ?? 1));
    const limit = Math.min(Math.max(Math.floor(options.limit ?? 20), 1), MAX_LIMIT);

    const flagged = await this.assess(platformId);

    const active = await this.findStudentContactsService.activeIds(
      platformId,
      flagged.map((row) => row.platformAccount),
    );
    const rows = flagged
      .filter((row) => active.has(row.platformAccount))
      .sort(
        (a, b) =>
          Number(b.level === RiskLevel.HIGH) - Number(a.level === RiskLevel.HIGH) ||
          b.daysInactive - a.daysInactive ||
          a.platformAccount.localeCompare(b.platformAccount),
      );

    const summary: AtRiskSummary = {
      total: rows.length,
      high: rows.filter((row) => row.level === RiskLevel.HIGH).length,
      neverStarted: rows.filter((row) => row.reasons.includes(RiskReason.NEVER_STARTED)).length,
      inactive: rows.filter((row) => row.reasons.includes(RiskReason.INACTIVE)).length,
      expiring: rows.filter((row) => row.reasons.includes(RiskReason.EXPIRING)).length,
    };

    const filtered = options.reason ? rows.filter((row) => row.reasons.includes(options.reason!)) : rows;
    const shown = filtered.slice((page - 1) * limit, page * limit);
    const ids = shown.map((row) => row.platformAccount);

    const [contacts, nudges] = await Promise.all([
      this.findStudentContactsService.execute(platformId, ids),
      this.nudgeModel.aggregate<{ _id: Types.ObjectId; at: Date }>([
        {
          $match: {
            platform,
            kind: NudgeKind.INACTIVE,
            platformAccount: { $in: ids.map((id) => new Types.ObjectId(id)) },
          },
        },
        { $group: { _id: '$platformAccount', at: { $max: '$createdAt' } } },
      ]),
    ]);
    const nudgedAt = new Map(nudges.map((row) => [String(row._id), row.at] as const));

    return {
      summary,
      students: shown.map((row) => ({
        ...row,
        contact: contacts.get(row.platformAccount) ?? { name: '', email: null, phone: null },
        lastNudgeAt: nudgedAt.get(row.platformAccount) ?? null,
      })),
      pagination: this.pagination.buildMeta(filtered.length, page, limit),
    };
  }

  async forAccounts(platformId: string, ids: string[]): Promise<Map<string, RiskRow>> {
    const wanted = new Set(ids);
    const rows = await this.assess(platformId);
    return new Map(rows.filter((row) => wanted.has(row.platformAccount)).map((row): [string, RiskRow] => [row.platformAccount, row]));
  }

  private async assess(platformId: string): Promise<RiskRow[]> {
    const platform = new Types.ObjectId(platformId);
    const now = new Date();

    const access = await this.accessByAccount(platform, now);

    const courses = await this.courseModel
      .find({ platform, deleted: false, status: CourseStatus.PUBLISHED })
      .select('_id')
      .lean();
    const published = courses.map((course) => String(course._id));

    const ready = await this.lessonModel
      .find({ platform, course: { $in: courses.map((course) => course._id) }, deleted: false, ...READY_LESSON_FILTER })
      .select('course')
      .lean();
    const lessonsOf = new Map<string, number>();
    for (const lesson of ready) lessonsOf.set(String(lesson.course), (lessonsOf.get(String(lesson.course)) ?? 0) + 1);

    const progress = access.size
      ? await this.progressModel.aggregate<{
          _id: { account: Types.ObjectId; course: Types.ObjectId };
          completed: number;
          last: Date;
        }>([
          { $match: { platform, lesson: { $in: ready.map((lesson) => lesson._id) } } },
          {
            $group: {
              _id: { account: '$platformAccount', course: '$course' },
              completed: { $sum: { $cond: [{ $ne: ['$completedAt', null] }, 1, 0] } },
              last: { $max: '$updatedAt' },
            },
          },
        ])
      : [];

    const doneOf = new Map<string, Map<string, number>>();
    const lastOf = new Map<string, Date>();
    for (const row of progress) {
      const account = String(row._id.account);
      if (!doneOf.has(account)) doneOf.set(account, new Map());
      doneOf.get(account)!.set(String(row._id.course), row.completed);
      if (!lastOf.has(account) || row.last > lastOf.get(account)!) lastOf.set(account, row.last);
    }

    const flagged: RiskRow[] = [];
    for (const [account, grant] of access) {
      const open = (grant.all ? published : published.filter((id) => grant.courses.has(id))).filter(
        (id) => (lessonsOf.get(id) ?? 0) > 0,
      );
      if (!open.length) continue;

      const done = doneOf.get(account);
      const total = open.reduce((sum, id) => sum + (lessonsOf.get(id) ?? 0), 0);
      const completed = open.reduce((sum, id) => sum + Math.min(done?.get(id) ?? 0, lessonsOf.get(id) ?? 0), 0);
      if (completed >= total) continue;

      const lastActivityAt = lastOf.get(account) ?? null;
      const risk = assessRisk({ now, accessSince: grant.since, endsAt: grant.endsAt ?? null, lastActivityAt });
      if (!risk) continue;

      flagged.push({
        ...risk,
        platformAccount: account,
        lastActivityAt,
        endsAt: grant.endsAt ?? null,
        progressPercent: Math.round((completed / total) * 100),
      });
    }

    return flagged;
  }

  private async accessByAccount(platform: Types.ObjectId, now: Date): Promise<Map<string, Access>> {
    const entitlements = await this.entitlementModel
      .find({ platform, revokedAt: null, startsAt: { $lte: now }, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] })
      .select('platformAccount group scope course courses startsAt endsAt')
      .lean();

    const groupIds = [...new Set(entitlements.filter((row) => row.group).map((row) => String(row.group)))];
    const members = groupIds.length
      ? await this.accountModel
          .find({ platform, deleted: false, groups: { $in: groupIds.map((id) => new Types.ObjectId(id)) } })
          .select('groups')
          .lean()
      : [];
    const membersOf = new Map<string, string[]>();
    for (const account of members) {
      for (const group of account.groups ?? []) {
        const key = String(group);
        if (!membersOf.has(key)) membersOf.set(key, []);
        membersOf.get(key)!.push(String(account._id));
      }
    }

    const access = new Map<string, Access>();
    for (const row of entitlements) {
      const accounts = row.platformAccount ? [String(row.platformAccount)] : (membersOf.get(String(row.group)) ?? []);

      for (const account of accounts) {
        const grant = access.get(account) ?? { since: row.startsAt, endsAt: undefined, all: false, courses: new Set() };

        if (row.startsAt < grant.since) grant.since = row.startsAt;
        if (grant.endsAt !== null) {
          grant.endsAt = !row.endsAt ? null : !grant.endsAt || row.endsAt > grant.endsAt ? row.endsAt : grant.endsAt;
        }

        if (row.scope === EntitlementScope.ALL) grant.all = true;
        else if (row.scope === EntitlementScope.COURSE && row.course) grant.courses.add(String(row.course));
        else for (const course of row.courses ?? []) grant.courses.add(String(course));

        access.set(account, grant);
      }
    }
    return access;
  }
}
