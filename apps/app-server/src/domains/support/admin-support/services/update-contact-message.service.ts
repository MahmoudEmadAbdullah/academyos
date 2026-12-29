import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ContactMessage, ContactMessageDocument } from '../../support/schemas/contact-message.schema';
import { CONTACT_NOTE_MAX, ContactMessageStatus } from '@academyos/constants';

export interface UpdateContactMessageInput {
  id: string;
  status?: ContactMessageStatus | null;
  note?: string | null;
}

@Injectable()
export class UpdateContactMessageService {
  constructor(@InjectModel(ContactMessage.name) private readonly model: Model<ContactMessageDocument>) {}

  async execute(input: UpdateContactMessageInput, adminId: string) {
    const set: Partial<ContactMessage> = { handledBy: new Types.ObjectId(adminId), handledAt: new Date() };
    if (input.status) set.status = input.status;
    if (input.note != null) set.note = input.note.trim().slice(0, CONTACT_NOTE_MAX) || null;

    const row = Types.ObjectId.isValid(input.id)
      ? await this.model
          .findByIdAndUpdate(input.id, { $set: set }, { new: true })
          .populate<{ handledBy: { _id: Types.ObjectId; fullname?: string } | null }>({ path: 'handledBy', select: 'fullname' })
      : null;
    if (!row) throw new NotFoundException('الرسالة غير موجودة');
    return row;
  }
}
