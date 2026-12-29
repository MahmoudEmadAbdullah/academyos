import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { CourseDocument } from '../../courses/schemas/course.schema';
import { Entitlement, EntitlementDocument } from '../schemas/entitlement.schema';
import { AccessReason, CourseAccess, EntitlementScope } from '@academyos/enums';

export interface AccessResult {
  allowed: boolean;
  reason: AccessReason;
  endsAt: Date | null;
}

@Injectable()
export class CheckCourseAccessService {
  constructor(
    @InjectModel(Entitlement.name) private readonly entitlementModel: Model<EntitlementDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
  ) {}

  async execute(
    platformAccountId: string,
    course: CourseDocument,
    options: { preview?: boolean } = {},
  ): Promise<AccessResult> {
    if (course.access === CourseAccess.FREE) return { allowed: true, reason: AccessReason.FREE, endsAt: null };
    if (options.preview) return { allowed: true, reason: AccessReason.PREVIEW, endsAt: null };

    const active = await this.activeEntitlements(platformAccountId, course.platform as Types.ObjectId);
    const endsAt = coveringUntil(active, course._id as Types.ObjectId);

    return endsAt === undefined
      ? { allowed: false, reason: AccessReason.NONE, endsAt: null }
      : { allowed: true, reason: AccessReason.ENTITLED, endsAt };
  }

  async activeEntitlements(platformAccountId: string, platform: Types.ObjectId): Promise<ActiveEntitlement[]> {
    const account = await this.accountModel
      .findOne({ _id: new Types.ObjectId(platformAccountId), platform, deleted: false })
      .select('groups')
      .lean();
    if (!account) return [];

    const now = new Date();
    return this.entitlementModel
      .find({
        platform,
        revokedAt: null,
        startsAt: { $lte: now },
        $and: [
          { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] },
          { $or: [{ platformAccount: account._id }, { group: { $in: account.groups ?? [] } }] },
        ],
      })
      .select('scope course courses endsAt')
      .lean<ActiveEntitlement[]>();
  }
}

export interface ActiveEntitlement {
  scope: EntitlementScope;
  course: Types.ObjectId | null;
  courses?: Types.ObjectId[];
  endsAt: Date | null;
}

export function covers(row: ActiveEntitlement, course: Types.ObjectId): boolean {
  switch (row.scope) {
    case EntitlementScope.ALL:
      return true;
    case EntitlementScope.COURSE:
      return Boolean(row.course) && String(row.course) === String(course);
    case EntitlementScope.COURSES:
      return (row.courses ?? []).some((item) => String(item) === String(course));
    default:
      return false;
  }
}

export function coveringUntil(active: ActiveEntitlement[], course: Types.ObjectId): Date | null | undefined {
  const covering = active.filter((row) => covers(row, course));

  if (!covering.length) return undefined;
  if (covering.some((row) => !row.endsAt)) return null;
  return new Date(Math.max(...covering.map((row) => row.endsAt!.getTime())));
}
