import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RedeemPromoCodeService } from '../../promo-codes/services/redeem-promo-code.service';
import { TopUpRequest, TopUpRequestDocument } from '../schemas/top-up-request.schema';
import { TopUpStatus } from '@academyos/enums';

export interface TopUpPage {
  data: TopUpRequestDocument[];
  total: number;
}

@Injectable()
export class FindTopUpRequestsService {
  constructor(
    @InjectModel(TopUpRequest.name) private readonly model: Model<TopUpRequestDocument>,
    private readonly redeemPromoCodeService: RedeemPromoCodeService,
  ) {}

  mine(userId: string, limit = 30): Promise<TopUpRequestDocument[]> {
    return this.model
      .find({ user: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 100))
      .exec();
  }

  async all(status: TopUpStatus | null, page = 1, limit = 20): Promise<TopUpPage> {
    const filter = status ? { status } : {};
    const size = Math.min(Math.max(limit, 1), 100);
    const [data, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: status === TopUpStatus.AWAITING_REVIEW ? 1 : -1 })
        .skip((Math.max(page, 1) - 1) * size)
        .limit(size)
        .exec(),
      this.model.countDocuments(filter),
    ]);
    return { data, total };
  }

  async cancel(userId: string, requestId: string): Promise<TopUpRequestDocument> {
    const request = Types.ObjectId.isValid(requestId)
      ? await this.model.findOneAndUpdate(
          { _id: new Types.ObjectId(requestId), user: new Types.ObjectId(userId), status: TopUpStatus.AWAITING_REVIEW },
          { $set: { status: TopUpStatus.CANCELLED } },
          { new: true },
        )
      : null;
    if (!request) throw new NotFoundException('الطلب غير موجود أو تمّت مراجعته');
    if (request.intent?.promo) await this.redeemPromoCodeService.release(String(request.intent.promo.subscription));
    return request;
  }
}
