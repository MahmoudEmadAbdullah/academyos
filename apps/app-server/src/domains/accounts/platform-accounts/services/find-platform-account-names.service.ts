import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from '../schemas/platform-account.schema';

@Injectable()
export class FindPlatformAccountNamesService {
  constructor(@InjectModel(PlatformAccount.name) private readonly model: Model<PlatformAccountDocument>) {}

  async execute(platformId: string, ids: string[]): Promise<Map<string, string>> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return new Map();

    const rows = await this.model
      .find({ _id: { $in: valid.map((id) => new Types.ObjectId(id)) }, platform: new Types.ObjectId(platformId) })
      .select('displayName account')
      .populate<{ account: { fullname?: string } | null }>({ path: 'account', select: 'fullname' })
      .lean();

    const names = new Map<string, string>();
    for (const row of rows) {
      const name = row.displayName || row.account?.fullname;
      if (name) names.set(String(row._id), name);
    }
    return names;
  }
}
