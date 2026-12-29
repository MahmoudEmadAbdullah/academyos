import { currentStaffScope, ordersFilter } from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, PipelineStage, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Order, OrderDocument } from '../schemas/order.schema';
import { statusFilter } from '../utils/order-status.util';
import { OrderStatus } from '@academyos/enums';

export interface ListOrdersInput {
  platform: string;
  status?: OrderStatus;
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class ListPlatformOrdersService {
  constructor(
    @InjectModel(Order.name) private readonly model: Model<OrderDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(input: ListOrdersInput) {
    const match: FilterQuery<OrderDocument> = {
      platform: new Types.ObjectId(input.platform),
      ...(input.status ? statusFilter(input.status) : {}),
      ...ordersFilter(currentStaffScope()),
    };

    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $lookup: {
          from: 'platformaccounts',
          localField: 'platformAccount',
          foreignField: '_id',
          as: 'student',
          pipeline: [
            { $project: { displayName: 1, phone: 1, account: 1, scid: 1 } },
            {
              $lookup: {
                from: 'accounts',
                localField: 'account',
                foreignField: '_id',
                as: 'accountDoc',
                pipeline: [{ $project: { email: 1, fullname: 1 } }],
              },
            },
            { $unwind: '$accountDoc' },
          ],
        },
      },
      { $unwind: '$student' },
    ];

    const search = input.search?.trim();
    if (search) {
      const regex = { $regex: escapeRegex(search), $options: 'i' };
      pipeline.push({
        $match: {
          $or: [
            { code: regex },
            { 'student.displayName': regex },
            { 'student.accountDoc.fullname': regex },
            { 'student.accountDoc.email': regex },
          ],
        },
      });
    }

    const limit = Math.min(Math.max(input.limit ?? 24, 1), 100);
    const page = Math.max(input.page ?? 1, 1);

    const [rows, counted] = await Promise.all([
      this.model
        .aggregate([
          ...pipeline,
          { $sort: input.status === OrderStatus.AWAITING_REVIEW ? { updatedAt: 1 } : { createdAt: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $lookup: {
              from: 'manualproofs',
              localField: '_id',
              foreignField: 'order',
              as: 'proof',
              pipeline: [{ $sort: { createdAt: -1 } }, { $limit: 1 }],
            },
          },
          { $set: { proof: { $first: '$proof' } } },
        ])
        .exec(),
      this.model.aggregate([...pipeline, { $count: 'total' }]).exec(),
    ]);

    const totalItems = (counted[0]?.total as number) ?? 0;
    return { data: rows, pagination: this.pagination.buildMeta(totalItems, page, limit) };
  }
}

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
