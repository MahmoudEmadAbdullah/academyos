import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AFFILIATE_HOLD_DAYS_MAX, AFFILIATE_MIN_PAYOUT_MAX_MINOR, AFFILIATE_RATE_BPS_MAX } from 'src/shared/constants';
import { AffiliateProgram, AffiliateProgramDocument } from '../../affiliates/schemas/affiliate-program.schema';
import { FindAffiliateProgramService } from '../../affiliates/services/find-affiliate-program.service';

export interface SaveAffiliateProgramInput {
  enabled?: boolean | null;
  rateBps?: number | null;
  holdDays?: number | null;
  minPayoutMinor?: number | null;
  cookieDays?: number | null;
}

@Injectable()
export class SaveAffiliateProgramService {
  constructor(
    @InjectModel(AffiliateProgram.name) private readonly model: Model<AffiliateProgramDocument>,
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
  ) {}

  async execute(input: SaveAffiliateProgramInput, adminId: string): Promise<AffiliateProgramDocument> {
    const program = await this.findAffiliateProgramService.execute();
    const int = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max;

    if (input.rateBps != null && !int(input.rateBps, 0, AFFILIATE_RATE_BPS_MAX)) throw new BadRequestException('نسبة العمولة غير صالحة');
    if (input.holdDays != null && !int(input.holdDays, 0, AFFILIATE_HOLD_DAYS_MAX)) throw new BadRequestException('مدّة التعليق غير صالحة');
    if (input.minPayoutMinor != null && !int(input.minPayoutMinor, 100, AFFILIATE_MIN_PAYOUT_MAX_MINOR)) throw new BadRequestException('الحدّ الأدنى للسحب غير صالح');
    if (input.cookieDays != null && !int(input.cookieDays, 1, 90)) throw new BadRequestException('مدّة الرابط غير صالحة');

    const set: Partial<AffiliateProgram> = { updatedBy: new Types.ObjectId(adminId) };
    if (input.enabled != null) set.enabled = input.enabled;
    if (input.rateBps != null) set.rateBps = input.rateBps;
    if (input.holdDays != null) set.holdDays = input.holdDays;
    if (input.minPayoutMinor != null) set.minPayoutMinor = input.minPayoutMinor;
    if (input.cookieDays != null) set.cookieDays = input.cookieDays;
    return (await this.model.findByIdAndUpdate(program._id, { $set: set }, { new: true }))!;
  }
}
