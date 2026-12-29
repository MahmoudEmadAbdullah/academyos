import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Platform, PlatformDocument } from '../schemas/platform.schema';

@Injectable()
export class CountPlatformsByOwnerService {
  constructor(
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
  ) {}

  execute(ownerId: string): Promise<number> {
    return this.platformModel.countDocuments({ owner: new Types.ObjectId(ownerId), deleted: false });
  }
}
