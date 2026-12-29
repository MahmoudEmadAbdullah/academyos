import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaymentInstallation, PaymentInstallationDocument } from '../schemas/payment-installation.schema';

@Injectable()
export class ReorderPaymentInstallationsService {
  constructor(
    @InjectModel(PaymentInstallation.name) private readonly model: Model<PaymentInstallationDocument>,
  ) {}

  async execute(platformId: string, orderedIds: string[]): Promise<void> {
    const rows = await this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .select('position')
      .lean();
    const current = new Map(rows.map((row) => [String(row._id), row.position]));

    if (orderedIds.length !== current.size || new Set(orderedIds).size !== orderedIds.length || orderedIds.some((id) => !current.has(id))) {
      throw new BadRequestException('يجب أن تتضمّن قائمة الترتيب جميع طرق الدفع مرّة واحدة');
    }

    const ops = orderedIds
      .map((id, position) => ({ id, position }))
      .filter(({ id, position }) => current.get(id) !== position)
      .map(({ id, position }) => ({ updateOne: { filter: { _id: new Types.ObjectId(id) }, update: { $set: { position } } } }));

    if (ops.length) await this.model.bulkWrite(ops);
  }
}
