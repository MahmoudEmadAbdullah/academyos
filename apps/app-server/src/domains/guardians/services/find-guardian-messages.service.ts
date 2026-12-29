import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { GuardianMessage, GuardianMessageDocument } from '../schemas/guardian-message.schema';

@Injectable()
export class FindGuardianMessagesService {
  constructor(
    @InjectModel(GuardianMessage.name) private readonly model: Model<GuardianMessageDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(platformId: string, input: { page?: number; limit?: number } = {}) {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(Math.max(Math.floor(input.limit ?? 30), 1), 100);
    const filter = { platform: new Types.ObjectId(platformId) };
    const [rows, total] = await Promise.all([
      this.model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    return { rows, pagination: this.pagination.buildMeta(total, page, limit) };
  }
}
