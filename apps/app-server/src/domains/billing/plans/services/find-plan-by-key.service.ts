import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Plan, PlanDocument } from '../schemas/plan.schema';

@Injectable()
export class FindPlanByKeyService {
  constructor(@InjectModel(Plan.name) private readonly model: Model<PlanDocument>) {}

  execute(key: string): Promise<PlanDocument | null> {
    return this.model.findOne({ key: key.trim().toLowerCase(), deleted: false }).exec();
  }
}
