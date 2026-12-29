import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { isValidScid } from 'src/shared/utils/scid.util';
import { Media, MediaDocument } from '../schemas/media.schema';
import { MediaStatus } from '@academyos/enums';

@Injectable()
export class FindMediaByIdsService {
  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
  ) {}

  execute(refs: string[]): Promise<MediaDocument[]> {
    const scids = refs.filter(isValidScid);
    const objectIds = refs.filter((ref) => Types.ObjectId.isValid(ref)).map((ref) => new Types.ObjectId(ref));

    if (!scids.length && !objectIds.length) return Promise.resolve([]);

    const match: FilterQuery<MediaDocument>[] = [];
    if (scids.length) match.push({ scid: { $in: scids } });
    if (objectIds.length) match.push({ _id: { $in: objectIds } });

    return this.mediaModel
      .find({ $or: match, deleted: false, status: MediaStatus.READY })
      .exec();
  }
}
