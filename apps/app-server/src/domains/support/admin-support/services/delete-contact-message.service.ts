import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ContactMessage, ContactMessageDocument } from '../../support/schemas/contact-message.schema';

@Injectable()
export class DeleteContactMessageService {
  constructor(@InjectModel(ContactMessage.name) private readonly model: Model<ContactMessageDocument>) {}

  async execute(id: string): Promise<void> {
    const result = Types.ObjectId.isValid(id) ? await this.model.deleteOne({ _id: id }) : null;
    if (!result?.deletedCount) throw new NotFoundException('الرسالة غير موجودة');
  }
}
