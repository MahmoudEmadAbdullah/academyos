import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Entitlement, EntitlementDocument } from '../schemas/entitlement.schema';

@Injectable()
export class RevokeAccessService {
  constructor(@InjectModel(Entitlement.name) private readonly model: Model<EntitlementDocument>) {}

  async execute(platformId: string, id: string): Promise<EntitlementDocument> {
    const query = resolveIdQuery(id);
    const entitlement = query
      ? await this.model.findOneAndUpdate(
          { ...query, platform: new Types.ObjectId(platformId), revokedAt: null },
          { $set: { revokedAt: new Date() } },
          { new: true },
        )
      : null;

    if (!entitlement) throw new NotFoundException('التصريح غير موجود أو ملغي');
    return entitlement;
  }
}
