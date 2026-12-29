import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TransferMethodKind } from '@academyos/enums';

export type TransferMethodDocument = TransferMethod & Document;

@Schema({ timestamps: true })
export class TransferMethod {
  @Prop({ type: String, enum: Object.values(TransferMethodKind), required: true })
  kind: TransferMethodKind;

  @Prop({ type: { ar: String, en: String }, _id: false, required: true })
  label: { ar: string; en: string };

  @Prop({ required: true, trim: true })
  number: string;

  @Prop({ type: String, default: '', trim: true })
  holderName: string;

  @Prop({ type: { ar: String, en: String }, _id: false, default: () => ({ ar: '', en: '' }) })
  instructions: { ar: string; en: string };

  @Prop({ type: Types.ObjectId, ref: 'Currency', default: null })
  currency: Types.ObjectId | null;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const TransferMethodSchema = SchemaFactory.createForClass(TransferMethod);
