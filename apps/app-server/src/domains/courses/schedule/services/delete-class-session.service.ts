import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ScheduleMeetingsService } from 'src/domains/apps/meetings/services';
import { ClassSession, ClassSessionDocument } from '../schemas/class-session.schema';
import { SaveClassSessionService } from './save-class-session.service';

@Injectable()
export class DeleteClassSessionService {
  constructor(
    @InjectModel(ClassSession.name) private readonly model: Model<ClassSessionDocument>,
    private readonly saveClassSessionService: SaveClassSessionService,
    private readonly scheduleMeetingsService: ScheduleMeetingsService,
  ) {}

  async execute(platformId: string, id: string, following = false): Promise<number> {
    const session = await this.saveClassSessionService.find(platformId, id);
    if (!following || !session.series) {
      await this.model.updateOne({ _id: session._id }, { $set: { deleted: true } });
      this.removeMeetings(platformId, [session]);
      return 1;
    }
    const filter = {
      platform: new Types.ObjectId(platformId),
      series: session.series,
      startsAt: { $gte: session.startsAt },
      deleted: false,
    };
    const rows = await this.model.find(filter).select('_id meeting');
    const result = await this.model.updateMany({ _id: { $in: rows.map((row) => row._id) }, deleted: false }, { $set: { deleted: true } });
    this.removeMeetings(platformId, rows);
    return result.modifiedCount;
  }

  private removeMeetings(platformId: string, rows: Pick<ClassSessionDocument, 'meeting'>[]): void {
    const meetings = rows.flatMap((row) => (row.meeting ? [{ provider: row.meeting.provider, externalId: row.meeting.externalId }] : []));
    if (meetings.length) this.scheduleMeetingsService.remove(platformId, meetings).catch(() => undefined);
  }
}
