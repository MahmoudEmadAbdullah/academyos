import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';

@Injectable()
export class FindUserNamesService {
  constructor(@InjectModel(User.name) private readonly model: Model<UserDocument>) {}

  async execute(ids: string[]): Promise<Map<string, string>> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return new Map();

    const rows = await this.model
      .find({ _id: { $in: valid.map((id) => new Types.ObjectId(id)) } })
      .select('fullname')
      .lean();

    return new Map(rows.filter((row) => row.fullname).map((row) => [String(row._id), row.fullname]));
  }
}
