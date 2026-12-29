import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { AFFILIATE_PAYOUT_REFERENCE_MAX } from 'src/shared/constants';
import { AffiliateCommission, AffiliateCommissionDocument } from '../../affiliates/schemas/affiliate-commission.schema';
import { AffiliatePayout, AffiliatePayoutDocument } from '../../affiliates/schemas/affiliate-payout.schema';
import { pageOf, paginationOf, type PageInput } from '../../affiliates/services/find-affiliate-records.service';
import { FindAffiliatesPageService } from './find-affiliates-page.service';
import { assertReason } from './manage-affiliate.service';
import { AFFILIATE_PAYOUT_STATUSES, AffiliatePayoutStatus } from '@academyos/constants';

@Injectable()
export class SettleAffiliatePayoutsService {
  constructor(
    @InjectModel(AffiliatePayout.name) private readonly model: Model<AffiliatePayoutDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    private readonly findAffiliatesPageService: FindAffiliatesPageService,
    private readonly notifyService: NotifyService,
  ) {}

  async page(input: PageInput & { status?: AffiliatePayoutStatus | null }) {
    const { page, limit, skip } = pageOf(input);
    const filter: FilterQuery<AffiliatePayoutDocument> = input.status ? { status: input.status } : { status: { $ne: 'cancelled' } };
    const sort = input.status === 'requested' ? { createdAt: 1 as const, _id: 1 as const } : { createdAt: -1 as const, _id: -1 as const };
    const [rows, total, grouped] = await Promise.all([
      this.model.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      this.model.countDocuments(filter),
      this.model.aggregate<{ _id: AffiliatePayoutStatus; count: number }>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    const users = await this.findAffiliatesPageService.identities([...rows.map((row) => row.user), ...rows.flatMap((row) => [row.paidBy, row.rejectedBy].filter((id): id is Types.ObjectId => Boolean(id)))]);
    const counts = Object.fromEntries(AFFILIATE_PAYOUT_STATUSES.map((status) => [status, 0])) as Record<AffiliatePayoutStatus, number>;
    for (const row of grouped) if (row._id in counts) counts[row._id] = row.count;

    return {
      data: rows.map((row) => ({
        payout: row,
        user: users.get(String(row.user)) ?? null,
        handledBy: users.get(String(row.paidBy ?? row.rejectedBy)) ?? null,
      })),
      counts,
      pagination: paginationOf(page, limit, total),
    };
  }

  async markPaid(id: string, rawReference: string, adminId: string): Promise<AffiliatePayoutDocument> {
    const reference = rawReference?.trim() ?? '';
    if (!reference || reference.length > AFFILIATE_PAYOUT_REFERENCE_MAX) throw new BadRequestException('يُرجى كتابة رقم عملية التحويل');
    const now = new Date();
    const row = await this.model.findOneAndUpdate(
      { _id: this.id(id), status: 'requested', kind: 'cash' },
      { $set: { status: 'paid', reference, paidBy: new Types.ObjectId(adminId), paidAt: now } },
      { new: true },
    );
    if (!row) throw await this.conflict(id);
    await this.commissionModel.updateMany({ payout: row._id }, { $set: { paidOutAt: now } });
    this.notifyService.affiliatePayoutPaid(row._id, row.amountMinor, reference, row.user);
    return row;
  }

  async reject(id: string, rawReason: string, adminId: string): Promise<AffiliatePayoutDocument> {
    const reason = assertReason(rawReason);
    const row = await this.model.findOneAndUpdate(
      { _id: this.id(id), status: 'requested' },
      { $set: { status: 'rejected', rejectReason: reason, rejectedBy: new Types.ObjectId(adminId), rejectedAt: new Date() } },
      { new: true },
    );
    if (!row) throw await this.conflict(id);
    await this.commissionModel.updateMany({ payout: row._id, paidOutAt: null }, { $set: { payout: null } });
    this.notifyService.affiliatePayoutRejected(row._id, row.amountMinor, reason, row.user);
    return row;
  }

  private id(id: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('طلب السحب غير موجود');
    return new Types.ObjectId(id);
  }

  private async conflict(id: string) {
    const exists = await this.model.exists({ _id: this.id(id) });
    return exists ? new ConflictException('تمت معالجة طلب السحب هذا بالفعل') : new NotFoundException('طلب السحب غير موجود');
  }
}
