import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PromoCode, PromoCodeDocument } from '../../promo-codes/schemas/promo-code.schema';

@Injectable()
export class DeletePromoCodeService {
  constructor(@InjectModel(PromoCode.name) private readonly model: Model<PromoCodeDocument>) {}

  async execute(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('كود الخصم غير موجود');
    const promo = await this.model.findOneAndUpdate({ _id: id, deleted: false }, { $set: { deleted: true, active: false } });
    if (!promo) throw new NotFoundException('كود الخصم غير موجود');
  }
}
