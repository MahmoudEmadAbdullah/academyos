import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AssistantBan, AssistantBanDocument } from '../schemas/assistant-ban.schema';
import { AtlasBanKind } from '@academyos/enums';

@Injectable()
export class CheckAssistantBanService {
  constructor(@InjectModel(AssistantBan.name) private readonly model: Model<AssistantBanDocument>) {}

  async execute(platformId: string, userId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(platformId) || !Types.ObjectId.isValid(userId)) return false;
    const found = await this.model.exists({
      $or: [
        { kind: AtlasBanKind.USER, target: new Types.ObjectId(userId) },
        { kind: AtlasBanKind.PLATFORM, target: new Types.ObjectId(platformId) },
      ],
    });
    return Boolean(found);
  }
}
