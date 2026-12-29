import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JoinCode, JoinCodeDocument } from '../schemas/join-code.schema';

@Injectable()
export class FindJoinCodesService {
  constructor(@InjectModel(JoinCode.name) private readonly model: Model<JoinCodeDocument>) {}

  execute(platformId: string, groupId: Types.ObjectId) {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), group: groupId })
      .sort({ createdAt: -1 })
      .limit(100);
  }
}
