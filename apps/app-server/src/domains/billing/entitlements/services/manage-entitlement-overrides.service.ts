import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ENTITLEMENTS, EntitlementValue, isEntitlementKey } from 'src/shared/constants';
import { EntitlementOverride, EntitlementOverrideDocument } from '../schemas/entitlement-override.schema';
import { EntitlementKind } from '@academyos/enums';

export interface SetOverrideInput {
  platformId: string;
  key: string;
  value: EntitlementValue;
  reason?: string | null;
  expiresAt?: Date | null;
  adminId: string;
}

@Injectable()
export class ManageEntitlementOverridesService {
  constructor(@InjectModel(EntitlementOverride.name) private readonly model: Model<EntitlementOverrideDocument>) {}

  find(platformId: string): Promise<EntitlementOverrideDocument[]> {
    return this.model.find({ platform: new Types.ObjectId(platformId) }).sort({ key: 1 }).exec();
  }

  async set(input: SetOverrideInput): Promise<EntitlementOverrideDocument> {
    if (!isEntitlementKey(input.key)) throw new BadRequestException(`استحقاق غير معروف: ${input.key}`);
    const isFeature = ENTITLEMENTS[input.key].kind === EntitlementKind.FEATURE;
    if (isFeature ? typeof input.value !== 'boolean' : !Number.isInteger(input.value) || (input.value as number) < -1) {
      throw new BadRequestException('قيمة غير صالحة لهذا الاستحقاق');
    }
    if (input.expiresAt && input.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('تاريخ انتهاء الاستثناء يجب أن يكون في المستقبل');
    }

    const scope = { platform: new Types.ObjectId(input.platformId), key: input.key };
    return this.model
      .findOneAndUpdate(
        scope,
        {
          $set: {
            value: input.value,
            reason: input.reason?.trim().slice(0, 300) ?? '',
            expiresAt: input.expiresAt ?? null,
            admin: new Types.ObjectId(input.adminId),
          },
        },
        { upsert: true, new: true },
      )
      .exec();
  }

  async remove(platformId: string, key: string): Promise<void> {
    const result = await this.model.deleteOne({ platform: new Types.ObjectId(platformId), key });
    if (!result.deletedCount) throw new NotFoundException('لا يوجد استثناء بهذا المفتاح');
  }
}
