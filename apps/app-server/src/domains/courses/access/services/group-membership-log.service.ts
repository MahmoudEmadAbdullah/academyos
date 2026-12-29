import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GroupMembership, GroupMembershipDocument } from '../schemas/group-membership.schema';

type Id = Types.ObjectId | string;
const oid = (id: Id) => new Types.ObjectId(String(id));

const LEGACY_START = new Date(0);

@Injectable()
export class GroupMembershipLogService {
  private readonly logger = new Logger(GroupMembershipLogService.name);

  constructor(@InjectModel(GroupMembership.name) private readonly model: Model<GroupMembershipDocument>) {}

  async open(platform: Id, group: Id, accounts: Id[], source: string, by?: Id | null, at = new Date()): Promise<void> {
    if (!accounts.length) return;
    await this.model
      .insertMany(
        accounts.map((account) => ({
          platform: oid(platform),
          group: oid(group),
          platformAccount: oid(account),
          startsAt: at,
          source,
          by: by ? oid(by) : null,
        })),
        { ordered: false },
      )
      .catch((error: { code?: number; writeErrors?: unknown[] }) => {
        if (error?.code !== 11000 && !error?.writeErrors) this.logger.warn(`membership open failed · ${String(error)}`);
      });
  }

  async close(platform: Id, group: Id, accounts: Id[] | 'all', reason: string, at = new Date()): Promise<void> {
    if (accounts !== 'all' && !accounts.length) return;
    if (accounts !== 'all') {
      const opened = new Set(
        (await this.model.find({ group: oid(group), endsAt: null, platformAccount: { $in: accounts.map(oid) } }).distinct('platformAccount')).map(String),
      );
      const legacy = accounts.map(String).filter((account) => !opened.has(account));
      if (legacy.length) {
        await this.model
          .insertMany(
            legacy.map((account) => ({
              platform: oid(platform),
              group: oid(group),
              platformAccount: oid(account),
              startsAt: LEGACY_START,
              endsAt: at,
              source: 'legacy',
              endReason: reason,
            })),
            { ordered: false },
          )
          .catch((error) => this.logger.warn(`membership legacy close failed · ${String(error)}`));
      }
    }
    await this.model
      .updateMany(
        {
          platform: oid(platform),
          group: oid(group),
          endsAt: null,
          ...(accounts === 'all' ? {} : { platformAccount: { $in: accounts.map(oid) } }),
        },
        { $set: { endsAt: at, endReason: reason } },
      )
      .catch((error) => this.logger.warn(`membership close failed · ${String(error)}`));
  }

  async membersAt(platform: Id, group: Id, at: Date, current: Id[] = []): Promise<string[]> {
    const rows = await this.model
      .find({ platform: oid(platform), group: oid(group), startsAt: { $lte: at } })
      .select('platformAccount startsAt endsAt')
      .lean();
    const covered = new Set(rows.filter((row) => !row.endsAt || row.endsAt > at).map((row) => String(row.platformAccount)));
    const anyRow = new Set(
      (await this.model.distinct('platformAccount', { platform: oid(platform), group: oid(group) })).map(String),
    );
    for (const account of current.map(String)) {
      if (!anyRow.has(account)) covered.add(account);
    }
    return [...covered];
  }

  history(platform: Id, account: Id): Promise<GroupMembershipDocument[]> {
    return this.model.find({ platform: oid(platform), platformAccount: oid(account) }).sort({ startsAt: -1 }).limit(100).exec();
  }

  async since(platform: Id, group: Id): Promise<Map<string, Date>> {
    const rows = await this.model
      .find({ platform: oid(platform), group: oid(group), endsAt: null })
      .select('platformAccount startsAt')
      .lean();
    return new Map(rows.map((row) => [String(row.platformAccount), row.startsAt]));
  }
}
