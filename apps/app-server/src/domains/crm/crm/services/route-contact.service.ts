import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { cairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { crmAutoAssignEnabled } from '../crm.config';
import { CrmContact, CrmContactDocument } from '../schemas/crm-contact.schema';
import { CrmRep, CrmRepDocument } from '../schemas/crm-rep.schema';
import { pickAssignee } from '../utils/crm.util';

@Injectable()
export class RouteContactService {
  private readonly logger = new Logger(RouteContactService.name);

  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmRep.name) private readonly repModel: Model<CrmRepDocument>,
  ) {}

  enabled(): boolean {
    return crmAutoAssignEnabled();
  }

  async execute(previousOwner: Types.ObjectId | null = null, now = new Date()): Promise<Types.ObjectId | null> {
    if (!this.enabled()) return null;
    try {
      const reps = await this.repModel.find({ active: true }).select('user weight dailyCapacity awayUntil').lean();
      if (!reps.length) return null;
      const ids = reps.map((rep) => rep.user);
      const since = startOfCairoDay(cairoDay(now));
      const rows = await this.contactModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { owner: { $in: ids }, assignedAt: { $gte: since } } },
        { $group: { _id: '$owner', count: { $sum: 1 } } },
      ]);
      const picked = pickAssignee(
        reps.map((rep) => ({ id: String(rep.user), weight: rep.weight ?? 1, dailyCapacity: rep.dailyCapacity ?? null, awayUntil: rep.awayUntil ?? null })),
        new Map(rows.map((row) => [String(row._id), row.count])),
        now,
        previousOwner ? String(previousOwner) : null,
      );
      return picked ? new Types.ObjectId(picked) : null;
    } catch (error) {
      this.logger.warn(`التوزيع التلقائي فشل — العميل للحوض: ${(error as Error).message}`);
      return null;
    }
  }
}
