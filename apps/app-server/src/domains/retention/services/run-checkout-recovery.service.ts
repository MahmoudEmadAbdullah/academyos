import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ABANDONED_AFTER_MS, AUTO_REMIND_UNTIL_MS } from 'src/shared/constants';
import { Order, OrderDocument } from 'src/domains/commerce/orders/schemas/order.schema';
import { StudentNudge, StudentNudgeDocument } from '../schemas/student-nudge.schema';
import { RetentionSettingsService } from './retention-settings.service';
import { SendStudentNudgesService } from './send-student-nudges.service';
import { NudgeKind, OrderStatus } from '@academyos/enums';

const PER_RUN = 50;

@Injectable()
export class RunCheckoutRecoveryService {
  private readonly logger = new Logger(RunCheckoutRecoveryService.name);

  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(StudentNudge.name) private readonly nudgeModel: Model<StudentNudgeDocument>,
    private readonly retentionSettingsService: RetentionSettingsService,
    private readonly sendStudentNudgesService: SendStudentNudgesService,
  ) {}

  async execute(): Promise<number> {
    const platforms = await this.retentionSettingsService.autoRemindPlatforms();
    const now = Date.now();
    let sent = 0;

    for (const platformId of platforms) {
      try {
        const platform = new Types.ObjectId(platformId);
        const orders = await this.orderModel
          .find({
            platform,
            status: OrderStatus.PENDING,
            expiresAt: { $gt: new Date(now) },
            createdAt: { $gte: new Date(now - AUTO_REMIND_UNTIL_MS), $lte: new Date(now - ABANDONED_AFTER_MS) },
          })
          .sort({ createdAt: 1 })
          .limit(PER_RUN * 2)
          .select('_id')
          .lean();
        if (!orders.length) continue;

        const nudged = await this.nudgeModel
          .find({ kind: NudgeKind.CHECKOUT, order: { $in: orders.map((order) => order._id) } })
          .select('order')
          .lean();
        const skip = new Set(nudged.map((row) => String(row.order)));

        const due = orders.map((order) => String(order._id)).filter((id) => !skip.has(id)).slice(0, PER_RUN);
        if (!due.length) continue;

        sent += (await this.sendStudentNudgesService.checkout(platformId, due, null)).sent;
      } catch (error) {
        this.logger.error(`checkout recovery failed · ${platformId} · ${(error as Error).message}`);
      }
    }
    return sent;
  }
}
