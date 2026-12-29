import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CrmRepDocument = HydratedDocument<CrmRep>;

@Schema({ timestamps: true, collection: 'crm_reps' })
export class CrmRep {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  user: Types.ObjectId;

  @Prop({ type: Boolean, default: true })
  active: boolean;

  @Prop({ type: Number, default: 1, min: 0, max: 10 })
  weight: number;

  @Prop({ type: Number, default: null, min: 1 })
  dailyCapacity: number | null;

  @Prop({ type: Date, default: null })
  awayUntil: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  addedBy: Types.ObjectId;

  createdAt?: Date;
}

export const CrmRepSchema = SchemaFactory.createForClass(CrmRep);
