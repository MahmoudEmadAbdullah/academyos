import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Plan, PlanDocument } from '../schemas/plan.schema';
import { PlanKind } from '@academyos/enums';

export interface FindPlansOptions {
  publicOnly?: boolean;
}

@Injectable()
export class FindPlansService {
  constructor(@InjectModel(Plan.name) private readonly model: Model<PlanDocument>) {}

  execute(options: FindPlansOptions = {}): Promise<PlanDocument[]> {
    return this.model
      .find({
        deleted: false,
        ...(options.publicOnly ? { visible: true, kind: PlanKind.PAID } : {}),
      })
      .sort({ order: 1, createdAt: 1 })
      .exec();
  }
}
