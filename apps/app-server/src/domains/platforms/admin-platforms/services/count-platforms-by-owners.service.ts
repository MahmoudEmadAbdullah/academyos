import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Platform, PlatformDocument } from '../../platforms/schemas/platform.schema';

@Injectable()
export class CountPlatformsByOwnersService {
  constructor(@InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>) {}

  async execute(ownerIds: string[]): Promise<Map<string, number>> {
    const valid = [...new Set(ownerIds)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return new Map();

    const rows = await this.platformModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { owner: { $in: valid.map((id) => new Types.ObjectId(id)) }, deleted: false } },
      { $group: { _id: '$owner', count: { $sum: 1 } } },
    ]);
    return new Map(rows.map((row) => [String(row._id), row.count]));
  }
}
