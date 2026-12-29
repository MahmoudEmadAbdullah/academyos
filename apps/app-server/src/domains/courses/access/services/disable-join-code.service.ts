import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { JoinCode, JoinCodeDocument } from '../schemas/join-code.schema';

@Injectable()
export class DisableJoinCodeService {
  constructor(@InjectModel(JoinCode.name) private readonly model: Model<JoinCodeDocument>) {}

  async execute(platformId: string, id: string): Promise<JoinCodeDocument> {
    const query = resolveIdQuery(id);
    const code = query
      ? await this.model.findOneAndUpdate(
          { ...query, platform: new Types.ObjectId(platformId) },
          { $set: { disabled: true } },
          { new: true },
        )
      : null;

    if (!code) throw new NotFoundException('الكود غير موجود');
    return code;
  }
}
