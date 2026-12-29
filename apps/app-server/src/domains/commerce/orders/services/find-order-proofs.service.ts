import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ManualProof, ManualProofDocument } from '../schemas/manual-proof.schema';

@Injectable()
export class FindOrderProofsService {
  constructor(@InjectModel(ManualProof.name) private readonly model: Model<ManualProofDocument>) {}

  execute(platformId: string, orderId: Types.ObjectId): Promise<ManualProofDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), order: orderId })
      .sort({ createdAt: -1 })
      .exec();
  }
}
