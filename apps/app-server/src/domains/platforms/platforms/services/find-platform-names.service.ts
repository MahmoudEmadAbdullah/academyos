import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Platform, PlatformDocument } from '../schemas/platform.schema';

@Injectable()
export class FindPlatformNamesService {
  constructor(@InjectModel(Platform.name) private readonly model: Model<PlatformDocument>) {}

  async execute(ids: string[]): Promise<Map<string, string>> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return new Map();
    const rows = await this.model
      .find({ _id: { $in: valid.map((id) => new Types.ObjectId(id)) } })
      .select('name')
      .lean();
    return new Map(rows.map((row) => [String(row._id), row.name]));
  }
}
