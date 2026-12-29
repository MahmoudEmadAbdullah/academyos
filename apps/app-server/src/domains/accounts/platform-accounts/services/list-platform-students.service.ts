import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, PipelineStage, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { arabicToEnglishNumbers } from 'src/shared/utils/phone.util';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from '../schemas/platform-account.schema';
import { PlatformAccountStatus } from '@academyos/enums';

export interface ListStudentsInput {
  platform: string;
  page?: number;
  limit?: number;
  status?: PlatformAccountStatus;
  group?: string;
  search?: string;
  only?: string[] | null;
}

@Injectable()
export class ListPlatformStudentsService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly model: Model<PlatformAccountDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(input: ListStudentsInput) {
    const match: FilterQuery<PlatformAccountDocument> = {
      platform: new Types.ObjectId(input.platform),
      deleted: false,
    };

    if (input.status) match.status = input.status;
    if (input.only) match._id = { $in: input.only.map((id) => new Types.ObjectId(id)) };
    if (input.group && Types.ObjectId.isValid(input.group)) match.groups = new Types.ObjectId(input.group);

    const search = input.search?.trim();
    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $lookup: {
          from: 'accounts',
          localField: 'account',
          foreignField: '_id',
          as: 'accountDoc',
          pipeline: [{ $project: { email: 1, fullname: 1, blocked: 1, lastSeenAt: 1 } }],
        },
      },
      { $unwind: '$accountDoc' },
    ];

    if (search) {
      const regex = { $regex: escapeRegex(search), $options: 'i' };

      const digits = arabicToEnglishNumbers(search).replace(/\D/g, '').replace(/^0+/, '');
      const byPhone = digits.length >= 3 ? [{ phone: { $regex: digits } }] : [];

      pipeline.push({
        $match: {
          $or: [
            { displayName: regex },
            ...byPhone,
            { 'accountDoc.fullname': regex },
            { 'accountDoc.email': regex },
          ],
        },
      });
    }

    const limit = Math.min(Math.max(input.limit ?? 24, 1), 100);
    const page = Math.max(input.page ?? 1, 1);

    const [rows, counted] = await Promise.all([
      this.model
        .aggregate([...pipeline, { $sort: { joinedAt: -1 } }, { $skip: (page - 1) * limit }, { $limit: limit }])
        .exec(),
      this.model.aggregate([...pipeline, { $count: 'total' }]).exec(),
    ]);

    const totalItems = (counted[0]?.total as number) ?? 0;

    return {
      data: rows,
      pagination: this.pagination.buildMeta(totalItems, page, limit),
    };
  }
}

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
