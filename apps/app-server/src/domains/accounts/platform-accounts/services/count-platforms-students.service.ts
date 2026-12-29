import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from '../schemas/platform-account.schema';

@Injectable()
export class CountPlatformsStudentsService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly model: Model<PlatformAccountDocument>,
  ) {}

  async execute(platformIds: string[]): Promise<Map<string, number>> {
    if (!platformIds.length) return new Map();

    const rows = await this.model.aggregate<{ _id: Types.ObjectId; count: number }>([
      {
        $match: {
          platform: { $in: platformIds.map((id) => new Types.ObjectId(id)) },
          deleted: false,
        },
      },
      { $group: { _id: '$platform', count: { $sum: 1 } } },
    ]);

    return new Map(rows.map((row) => [String(row._id), row.count]));
  }
}
