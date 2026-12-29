import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Platform, PlatformDocument } from '../../platforms/schemas/platform.schema';

export interface PlatformBrief {
  _id: string;
  name: string;
  subdomain: string;
  owner: { _id: string; fullname: string; email: string | null; phone: string | null } | null;
}

@Injectable()
export class FindPlatformsByIdsService {
  constructor(@InjectModel(Platform.name) private readonly model: Model<PlatformDocument>) {}

  async execute(ids: string[]): Promise<Map<string, PlatformBrief>> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return new Map();

    const rows = await this.model
      .find({ _id: { $in: valid.map((id) => new Types.ObjectId(id)) } })
      .select('name subdomain owner')
      .populate<{ owner: { _id: unknown; fullname?: string; email?: string | null; phone?: string | null } | null }>({
        path: 'owner',
        select: 'fullname email phone',
      })
      .lean();

    return new Map(
      rows.map((row) => [
        String(row._id),
        {
          _id: String(row._id),
          name: row.name,
          subdomain: row.subdomain,
          owner: row.owner
            ? { _id: String(row.owner._id), fullname: row.owner.fullname ?? '', email: row.owner.email ?? null, phone: row.owner.phone ?? null }
            : null,
        },
      ]),
    );
  }
}
