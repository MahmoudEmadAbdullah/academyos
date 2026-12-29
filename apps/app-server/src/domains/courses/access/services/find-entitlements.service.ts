import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Entitlement, EntitlementDocument } from '../schemas/entitlement.schema';

@Injectable()
export class FindEntitlementsService {
  constructor(@InjectModel(Entitlement.name) private readonly model: Model<EntitlementDocument>) {}

  execute(platformId: string, subject: { student?: string; group?: string }) {
    const filter: FilterQuery<EntitlementDocument> = {
      platform: new Types.ObjectId(platformId),
      revokedAt: null,
      $or: [{ endsAt: null }, { endsAt: { $gt: new Date() } }],
    };

    if (subject.student) filter.platformAccount = new Types.ObjectId(subject.student);
    if (subject.group) filter.group = new Types.ObjectId(subject.group);

    return this.model.find(filter).sort({ createdAt: -1 }).populate('course', 'title slug').populate('courses', 'title slug');
  }
}
