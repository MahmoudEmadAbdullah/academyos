import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { LEGAL_PAGE_KEYS, LegalPageKey } from '@academyos/constants';

export type LegalPageDocument = HydratedDocument<LegalPage>;

type Text = { ar: string; en: string };
const TEXT = { _id: false, ar: { type: String, default: '' }, en: { type: String, default: '' } };

@Schema({ timestamps: true, collection: 'site_legal_pages' })
export class LegalPage {
  @Prop({ type: String, enum: LEGAL_PAGE_KEYS, required: true, unique: true })
  key: LegalPageKey;

  @Prop({ type: TEXT, required: true })
  title: Text;

  @Prop({ type: TEXT, required: true })
  headline: Text;

  @Prop({ type: TEXT, default: () => ({ ar: '', en: '' }) })
  lead: Text;

  @Prop({ type: [{ _id: false, title: TEXT, body: TEXT }], default: [] })
  sections: { title: Text; body: Text }[];

  @Prop({ type: Date, required: true })
  contentUpdatedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  updatedBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const LegalPageSchema = SchemaFactory.createForClass(LegalPage);
