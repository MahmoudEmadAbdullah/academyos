import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { ContactMessage, ContactMessageDocument } from '../../support/schemas/contact-message.schema';
import { CONTACT_MESSAGE_STATUSES, ContactMessageStatus } from '@academyos/constants';

export interface FindContactMessagesPageInput {
  status?: ContactMessageStatus | null;
  search?: string | null;
  page?: number;
  limit?: number;
}

const MAX_LIMIT = 100;
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class FindContactMessagesPageService {
  constructor(@InjectModel(ContactMessage.name) private readonly model: Model<ContactMessageDocument>) {}

  async execute(input: FindContactMessagesPageInput) {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(input.limit ?? 20)));

    const filter: FilterQuery<ContactMessageDocument> = input.status ? { status: input.status } : {};
    const search = input.search?.trim().slice(0, 120);
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
    }

    const [rows, totalItems, grouped] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate<{ handledBy: { _id: Types.ObjectId; fullname?: string } | null }>({ path: 'handledBy', select: 'fullname' })
        .exec(),
      this.model.countDocuments(filter),
      this.model.aggregate<{ _id: ContactMessageStatus; count: number }>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const counts = Object.fromEntries(CONTACT_MESSAGE_STATUSES.map((status) => [status, 0])) as Record<ContactMessageStatus, number>;
    for (const row of grouped) if (row._id in counts) counts[row._id] = row.count;
    const all = Object.values(counts).reduce((sum, value) => sum + value, 0);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return {
      data: rows,
      counts: { all, ...counts },
      pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }
}
