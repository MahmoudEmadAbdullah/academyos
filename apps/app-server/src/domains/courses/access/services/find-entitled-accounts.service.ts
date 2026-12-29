import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { Entitlement, EntitlementDocument } from '../schemas/entitlement.schema';
import { EntitlementScope } from '@academyos/enums';

export interface EntitledAccounts {
  all: Set<string>;
  byCourse: Map<string, Set<string>>;
}

@Injectable()
export class FindEntitledAccountsService {
  constructor(
    @InjectModel(Entitlement.name) private readonly entitlementModel: Model<EntitlementDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
  ) {}

  async execute(platformId: string): Promise<EntitledAccounts> {
    const platform = new Types.ObjectId(platformId);
    const now = new Date();

    const entitlements = await this.entitlementModel
      .find({
        platform,
        revokedAt: null,
        startsAt: { $lte: now },
        $or: [{ endsAt: null }, { endsAt: { $gt: now } }],
      })
      .select('platformAccount group scope course courses')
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

    const result: EntitledAccounts = { all: new Set(), byCourse: new Map() };
    const courseSet = (course: Types.ObjectId): Set<string> => {
      const key = String(course);
      if (!result.byCourse.has(key)) result.byCourse.set(key, new Set());
      return result.byCourse.get(key)!;
    };

    for (const row of entitlements) {
      const accounts = row.platformAccount
        ? [String(row.platformAccount)]
        : (membersOf.get(String(row.group)) ?? []);
      if (!accounts.length) continue;

      const targets =
        row.scope === EntitlementScope.ALL
          ? [result.all]
          : row.scope === EntitlementScope.COURSE
            ? row.course
              ? [courseSet(row.course)]
              : []
            : (row.courses ?? []).map(courseSet);

      for (const target of targets) for (const account of accounts) target.add(account);
    }

    return result;
  }
}
