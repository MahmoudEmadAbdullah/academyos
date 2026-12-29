import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { EntitlementTextScope } from '@academyos/enums';

export type EntitlementTextDocument = HydratedDocument<EntitlementText>;

@Schema({ timestamps: true })
export class EntitlementText {
  @Prop({ type: String, enum: Object.values(EntitlementTextScope), required: true })
  scope: EntitlementTextScope;

  @Prop({ required: true, trim: true })
  key: string;

  @Prop({ type: { ar: String, en: String }, _id: false, required: true })
  label: { ar: string; en: string };

  @Prop({ type: Number, default: 0 })
  order: number;
}

export const EntitlementTextSchema = SchemaFactory.createForClass(EntitlementText);

EntitlementTextSchema.index({ scope: 1, key: 1 }, { unique: true });
