import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AffiliateCode, AffiliateCodeDocument } from '../schemas/affiliate-code.schema';
import { AffiliateAccessService } from './affiliate-access.service';

@Injectable()
export class SetAffiliateCodeActiveService {
  constructor(
    @InjectModel(AffiliateCode.name) private readonly model: Model<AffiliateCodeDocument>,
    private readonly affiliateAccessService: AffiliateAccessService,
  ) {}

  async execute(userId: string, codeId: string, active: boolean): Promise<AffiliateCodeDocument> {
    const affiliate = await this.affiliateAccessService.requireWritable(userId);
    const notFound = () => new NotFoundException('الكود غير موجود');
    if (!Types.ObjectId.isValid(codeId)) throw notFound();
    const row = await this.model.findOneAndUpdate({ _id: new Types.ObjectId(codeId), affiliate: affiliate._id }, { $set: { active } }, { new: true });
    if (!row) throw notFound();
    return row;
  }
}
