import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Platform, PlatformDocument } from '../../platforms/schemas/platform.schema';
import { PlatformStatus } from '@academyos/enums';

@Injectable()
export class CountPlatformsByStatusService {
  constructor(@InjectModel(Platform.name) private readonly model: Model<PlatformDocument>) {}

  async execute(): Promise<{ all: number; active: number; suspended: number }> {
    const rows = await this.model.aggregate<{ _id: string; count: number }>([{ $match: { deleted: false } }, { $group: { _id: '$status', count: { $sum: 1 } } }]);
    const of = (status: PlatformStatus) => rows.find((row) => row._id === status)?.count ?? 0;
    return { all: rows.reduce((sum, row) => sum + row.count, 0), active: of(PlatformStatus.ACTIVE), suspended: of(PlatformStatus.SUSPENDED) };
  }
}
