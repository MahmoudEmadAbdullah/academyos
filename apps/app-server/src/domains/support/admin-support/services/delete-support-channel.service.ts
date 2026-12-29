import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SupportChannel, SupportChannelDocument } from '../../support/schemas/support-channel.schema';

@Injectable()
export class DeleteSupportChannelService {
  constructor(@InjectModel(SupportChannel.name) private readonly model: Model<SupportChannelDocument>) {}

  async execute(id: string): Promise<void> {
    const result = Types.ObjectId.isValid(id) ? await this.model.deleteOne({ _id: id }) : null;
    if (!result?.deletedCount) throw new NotFoundException('وسيلة التواصل غير موجودة');
  }
}
