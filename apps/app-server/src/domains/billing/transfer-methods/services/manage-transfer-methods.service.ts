import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TransferMethod, TransferMethodDocument } from '../schemas/transfer-method.schema';
import { TransferMethodKind } from '@academyos/enums';

export interface SaveTransferMethodInput {
  kind: TransferMethodKind;
  label: { ar: string; en: string };
  number: string;
  holderName?: string | null;
  instructions?: { ar: string; en: string } | null;
  active?: boolean;
  order?: number;
}

@Injectable()
export class ManageTransferMethodsService {
  constructor(@InjectModel(TransferMethod.name) private readonly model: Model<TransferMethodDocument>) {}

  findActive(): Promise<TransferMethodDocument[]> {
    return this.model.find({ deleted: false, active: true }).sort({ order: 1, createdAt: 1 }).exec();
  }

  findAll(): Promise<TransferMethodDocument[]> {
    return this.model.find({ deleted: false }).sort({ order: 1, createdAt: 1 }).exec();
  }

  async findActiveById(id: string): Promise<TransferMethodDocument> {
    const method = Types.ObjectId.isValid(id)
      ? await this.model.findOne({ _id: new Types.ObjectId(id), deleted: false, active: true })
      : null;
    if (!method) throw new NotFoundException('وسيلة التحويل غير متاحة');
    return method;
  }

  async save(id: string | null, input: SaveTransferMethodInput): Promise<TransferMethodDocument> {
    const number = input.number.trim();
    if (!number) throw new BadRequestException('رقم التحويل مطلوب');
    if (!input.label.ar.trim() || !input.label.en.trim()) throw new BadRequestException('اسم الوسيلة مطلوب باللغتين');

    const data = {
      kind: input.kind,
      label: { ar: input.label.ar.trim(), en: input.label.en.trim() },
      number,
      holderName: input.holderName?.trim() ?? '',
      instructions: {
        ar: input.instructions?.ar?.trim() ?? '',
        en: input.instructions?.en?.trim() ?? '',
      },
      active: input.active ?? true,
      order: input.order ?? 0,
    };

    if (!id) return this.model.create(data);

    const method = Types.ObjectId.isValid(id) ? await this.model.findOne({ _id: id, deleted: false }) : null;
    if (!method) throw new NotFoundException('وسيلة التحويل غير موجودة');
    method.set(data);
    return method.save();
  }

  async remove(id: string): Promise<void> {
    const method = Types.ObjectId.isValid(id) ? await this.model.findOne({ _id: id, deleted: false }) : null;
    if (!method) throw new NotFoundException('وسيلة التحويل غير موجودة');
    method.deleted = true;
    await method.save();
  }
}
