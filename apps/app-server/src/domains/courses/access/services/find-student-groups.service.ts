import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StudentGroup, StudentGroupDocument } from '../schemas/student-group.schema';

export interface GroupStats {
  members: number;
  grants: number;
  activeCodes: number;
}

@Injectable()
export class FindStudentGroupsService {
  constructor(@InjectModel(StudentGroup.name) private readonly model: Model<StudentGroupDocument>) {}

  execute(platformId: string): Promise<(StudentGroupDocument & { stats: GroupStats })[]> {
    const platform = new Types.ObjectId(platformId);
    const now = new Date();

    return this.model
      .aggregate([
        { $match: { platform, deleted: false } },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: 'platformaccounts',
            let: { group: '$_id' },
            pipeline: [
              { $match: { platform, deleted: false } },
              { $match: { $expr: { $in: ['$$group', { $ifNull: ['$groups', []] }] } } },
              { $count: 'n' },
            ],
            as: 'members',
          },
        },
        {
          $lookup: {
            from: 'entitlements',
            let: { group: '$_id' },
            pipeline: [
              { $match: { $expr: { $eq: ['$group', '$$group'] }, revokedAt: null } },
              { $match: { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] } },
              { $count: 'n' },
            ],
            as: 'grants',
          },
        },
        {
          $lookup: {
            from: 'joincodes',
            let: { group: '$_id' },
            pipeline: [
              { $match: { $expr: { $and: [{ $eq: ['$group', '$$group'] }, { $lt: ['$uses', '$maxUses'] }] } } },
              { $match: { disabled: false, expiresAt: { $gt: now } } },
              { $count: 'n' },
            ],
            as: 'codes',
          },
        },
        {
          $addFields: {
            stats: {
              members: { $ifNull: [{ $first: '$members.n' }, 0] },
              grants: { $ifNull: [{ $first: '$grants.n' }, 0] },
              activeCodes: { $ifNull: [{ $first: '$codes.n' }, 0] },
            },
          },
        },
        { $project: { members: 0, grants: 0, codes: 0 } },
      ])
      .exec();
  }
}
