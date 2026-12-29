import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SupportChannel, SupportChannelDocument } from '../schemas/support-channel.schema';

@Injectable()
export class FindActiveSupportChannelsService {
  constructor(@InjectModel(SupportChannel.name) private readonly model: Model<SupportChannelDocument>) {}

  execute(): Promise<SupportChannelDocument[]> {
    return this.model.find({ active: true }).sort({ order: 1, createdAt: 1 }).exec();
  }
}
