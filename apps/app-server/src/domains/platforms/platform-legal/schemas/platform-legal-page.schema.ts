import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { PLATFORM_LEGAL_KEYS, PlatformLegalKey } from '@academyos/constants';

export type PlatformLegalPageDocument = HydratedDocument<PlatformLegalPage>;

export interface PlatformLegalSection {
  id: string;
  title: string;
  body: string;
}

@Schema({ timestamps: true, collection: 'platform_legal_pages' })
export class PlatformLegalPage {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, enum: PLATFORM_LEGAL_KEYS, required: true })
  key: PlatformLegalKey;

  @Prop({ type: Boolean, default: false })
  published: boolean;

  @Prop({ type: String, required: true })
  title: string;

  @Prop({ type: String, required: true })
  headline: string;

  @Prop({ type: String, default: '' })
  lead: string;

  @Prop({ type: [{ _id: false, id: String, title: String, body: String }], default: [] })
  sections: PlatformLegalSection[];

  @Prop({ type: Date, required: true })
  contentUpdatedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  updatedBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PlatformLegalPageSchema = SchemaFactory.createForClass(PlatformLegalPage);

PlatformLegalPageSchema.index({ platform: 1, key: 1 }, { unique: true });
