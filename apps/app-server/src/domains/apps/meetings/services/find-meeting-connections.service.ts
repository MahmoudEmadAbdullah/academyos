import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MeetingConnection, MeetingConnectionDocument } from '../schemas/meeting-connection.schema';
import { MeetingProvider } from '@academyos/enums';

@Injectable()
export class FindMeetingConnectionsService {
  constructor(@InjectModel(MeetingConnection.name) private readonly model: Model<MeetingConnectionDocument>) {}

  forPlatform(platform: string | Types.ObjectId): Promise<MeetingConnectionDocument[]> {
    return this.model.find({ platform: new Types.ObjectId(String(platform)) });
  }

  byProvider(platform: string | Types.ObjectId, provider: MeetingProvider): Promise<MeetingConnectionDocument | null> {
    return this.model.findOne({ platform: new Types.ObjectId(String(platform)), provider });
  }
}
