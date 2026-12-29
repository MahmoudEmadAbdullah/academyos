import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SharingAlert, SharingAlertDocument } from '../schemas/sharing-alert.schema';

const PAGE_SIZE = 20;

@Injectable()
export class FindSharingAlertsService {
  constructor(@InjectModel(SharingAlert.name) private readonly model: Model<SharingAlertDocument>) {}

  openCount(platformId: string): Promise<number> {
    return this.model.countDocuments({ platform: new Types.ObjectId(platformId), dismissedAt: null });
  }

  async page(platformId: string, options: { includeDismissed?: boolean; page?: number }) {
    const filter: Record<string, unknown> = { platform: new Types.ObjectId(platformId) };
    if (!options.includeDismissed) filter.dismissedAt = null;
    const page = Math.max(1, Math.floor(options.page ?? 1));

    const [rows, total, open] = await Promise.all([
      this.model
        .find(filter)
        .sort({ updatedAt: -1, _id: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .populate('platformAccount', 'displayName phone status'),
      this.model.countDocuments(filter),
      this.model.countDocuments({ platform: new Types.ObjectId(platformId), dismissedAt: null }),
    ]);
    return { rows, total, open, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  }

  async dismiss(platformId: string, id: string, userId: string): Promise<void> {
    const result = Types.ObjectId.isValid(id)
      ? await this.model.updateOne(
          { _id: new Types.ObjectId(id), platform: new Types.ObjectId(platformId) },
          { $set: { dismissedAt: new Date(), dismissedBy: new Types.ObjectId(userId) } },
        )
      : null;
    if (!result?.matchedCount) throw new NotFoundException('التنبيه غير موجود');
  }
}
