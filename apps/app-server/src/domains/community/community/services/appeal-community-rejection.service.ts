import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CommunityAnswerDocument, CommunityModerationLog, CommunityModerationLogDocument, CommunityPostDocument } from '../schemas';
import { CommunityActorService } from './community-actor.service';
import { CommunityTargetsService } from './community-targets.service';
import { CommunityTargetType } from '@academyos/constants';

@Injectable()
export class AppealCommunityRejectionService {
  constructor(
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
    private readonly actorService: CommunityActorService,
    private readonly targets: CommunityTargetsService,
  ) {}

  async execute(userId: string, type: CommunityTargetType, id: string): Promise<void> {
    const actor = await this.actorService.execute(userId, 'write', { allowInactive: true });
    const row = await this.targets.find(type, id);
    if (String(row.author) !== actor.memberId) throw new ForbiddenException('لا يمكنك تعديل محتوى لا تملكه');
    const model = this.targets.model(type);

    let updated = await model.updateOne({ _id: row._id, status: 'rejected', appealedAt: null }, { $set: { status: 'review', appealedAt: new Date() } });
    if (!updated.modifiedCount && type !== 'comment') {
      const revision = (row as CommunityPostDocument | CommunityAnswerDocument).revision;
      if (revision?.state === 'rejected') {
        updated = await model.updateOne({ _id: row._id, 'revision.state': 'rejected', appealedAt: null }, { $set: { 'revision.state': 'review', appealedAt: new Date() } });
      }
    }
    if (!updated.modifiedCount) throw new BadRequestException('طلب المراجعة متاح مرّة واحدة للمشاركة المرفوضة');

    await this.logModel.create({ targetType: type, target: row._id, member: row.author, action: 'appeal', by: 'system' });
  }
}
